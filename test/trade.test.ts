import { describe, expect, it } from 'vitest';
import { checkPriceGap } from '../src/core/checks/priceGap';
import { checkPriceImpact } from '../src/core/checks/priceImpact';
import type { JupQuote } from '../src/core/jupiter';
import { resolvePolicy } from '../src/core/policy';
import { BONK, fx, SOL } from './helpers';

const policy = resolvePolicy();
const qBonk = fx<JupQuote>('jup-quote-sol-bonk');
const qFresh = fx<JupQuote>('jup-quote-sol-fresh');
const prices = fx<Record<string, number>>('gt-price-sol-bonk-fresh');
const FRESH = qFresh.meta.mint!;
const infoFresh = fx('gt-info-fresh').data.data.attributes;
const freshDecimals = infoFresh.decimals as number;

function expectedGap(q: JupQuote, outDecimals: number, outMint: string) {
  const inUsd = (Number(q.inAmount) / 1e9) * prices.data[SOL];
  const outUsd = (Number(q.outAmount) / 10 ** outDecimals) * prices.data[outMint];
  return ((inUsd - outUsd) / inUsd) * 100;
}

describe('checkPriceGap (Jupiter quote vs CoinGecko onchain prices)', () => {
  const base = { inDecimals: 9, inSymbol: 'SOL', inPriceUsd: prices.data[SOL], quoteSource: qBonk.meta.source, priceSources: [prices.meta.source] };

  it('computes the gap for a liquid SOL→BONK quote and passes', () => {
    const r = checkPriceGap({ ...base, quote: qBonk.data, outDecimals: 5, outSymbol: 'BONK', outPriceUsd: prices.data[BONK], policy });
    const gap = expectedGap(qBonk.data, 5, BONK);
    expect((r.value as any).gapPct).toBeCloseTo(gap, 8);
    expect(Math.abs(gap)).toBeLessThan(policy.priceGap.warnPct);
    expect(r.status).toBe('pass');
    expect(r.sources.map((s) => s.kind)).toEqual(['jupiter', 'geckoterminal']);
    expect(r.sources[0].url).toContain('lite-api.jup.ag/swap/v1/quote');
  });

  it('grades the fresh-pool quote against policy thresholds', () => {
    const r = checkPriceGap({ ...base, quote: qFresh.data, outDecimals: freshDecimals, outSymbol: 'FRESH', outPriceUsd: prices.data[FRESH], policy });
    const gap = expectedGap(qFresh.data, freshDecimals, FRESH);
    const want = gap > 5 ? 'block' : gap > 2 ? 'warn' : gap < -2 ? 'warn' : 'pass';
    expect(r.status).toBe(want);
  });

  it('a stricter policy turns the same real quote into warn/block', () => {
    const gap = expectedGap(qBonk.data, 5, BONK);
    const strict = resolvePolicy({ priceGap: { warnPct: Math.abs(gap) / 2, blockPct: Math.abs(gap) * 10 } });
    const r = checkPriceGap({ ...base, quote: qBonk.data, outDecimals: 5, outSymbol: 'BONK', outPriceUsd: prices.data[BONK], policy: strict });
    expect(r.status).toBe('warn');
    const block = resolvePolicy({ priceGap: { warnPct: Math.abs(gap) / 4, blockPct: Math.abs(gap) / 2 } });
    expect(checkPriceGap({ ...base, quote: qBonk.data, outDecimals: 5, outSymbol: 'BONK', outPriceUsd: prices.data[BONK], policy: block }).status).toBe(gap > 0 ? 'block' : 'warn');
  });

  it('returns unknown (never pass) when CoinGecko has no price', () => {
    const r = checkPriceGap({ ...base, quote: qBonk.data, outDecimals: 5, outSymbol: 'BONK', outPriceUsd: null, policy });
    expect(r.status).toBe('unknown');
    expect(r.display).toMatch(/unknown/);
    expect(r.critical).toBe(true);
  });
});

describe('checkPriceImpact', () => {
  it('reads Jupiter priceImpactPct as a fraction', () => {
    const r = checkPriceImpact(qBonk.data, qBonk.meta.source, policy);
    expect((r.value as any).priceImpactPct).toBeCloseTo(Number(qBonk.data.priceImpactPct) * 100, 10);
  });

  it('grades the thin fresh-pool route', () => {
    const pct = Number(qFresh.data.priceImpactPct) * 100;
    const r = checkPriceImpact(qFresh.data, qFresh.meta.source, policy);
    expect(r.status).toBe(pct > 5 ? 'block' : pct > 1 ? 'warn' : 'pass');
    expect((r.value as any).hops).toBe(qFresh.data.routePlan.length);
  });

  it('unknown when Jupiter omits the field', () => {
    const q = { ...qBonk.data, priceImpactPct: undefined as any };
    expect(checkPriceImpact(q, qBonk.meta.source, policy).status).toBe('unknown');
  });
});
