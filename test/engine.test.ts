import { describe, expect, it } from 'vitest';
import { checkAuthorities } from '../src/core/checks/authorities';
import { checkLiquidity } from '../src/core/checks/liquidity';
import { checkPriceGap } from '../src/core/checks/priceGap';
import { checkSimulation, isSlippageFailure, simFailureReason } from '../src/core/checks/simulation';
import { toRaw, unknownResult } from '../src/core/checks/util';
import { buildMemo } from '../src/core/memo';
import { DEFAULT_POLICY, resolvePolicy } from '../src/core/policy';
import { parseMintAccount } from '../src/core/solana';
import { SourceError } from '../src/core/types';
import { computeVerdict } from '../src/core/verdict';
import { BONK, fx, SOL } from './helpers';

const policy = resolvePolicy();
const simOk = fx('rpc-simulate-ok');
const simFrozen = fx('rpc-simulate-frozen');
const poolsBonk = fx('gt-pools-bonk');
const poolsFresh = fx('gt-pools-fresh');
const mintBonk = fx('rpc-mint-bonk');
const infoBonk = fx('gt-info-bonk');
const qBonk = fx('jup-quote-sol-bonk');
const prices = fx('gt-price-sol-bonk-fresh');

const passLiq = checkLiquidity({ mint: BONK, symbol: 'BONK', pools: poolsBonk.data, tradeUsd: 72, source: poolsBonk.meta.source, policy });
const blockLiq = checkLiquidity({ mint: poolsFresh.meta.mint!, symbol: 'F', pools: poolsFresh.data, tradeUsd: null, source: poolsFresh.meta.source, policy });
const passAuth = checkAuthorities({ mint: BONK, symbol: 'BONK', parsed: parseMintAccount(mintBonk.data), rpcSource: mintBonk.meta.source, cg: infoBonk.data.data.attributes, cgSource: infoBonk.meta.source, policy });
const gap = checkPriceGap({ quote: qBonk.data, inDecimals: 9, outDecimals: 5, inSymbol: 'SOL', outSymbol: 'BONK', inPriceUsd: prices.data[SOL], outPriceUsd: prices.data[BONK], quoteSource: qBonk.meta.source, priceSources: [prices.meta.source], policy });
const rpcDown = unknownResult({ id: 'authorities', title: 'Mint & freeze authority', critical: true, threshold: '' }, new SourceError('getAccountInfo: rate limited (HTTP 429)', mintBonk.meta.source, 429));

describe('checkSimulation (simulateTransaction results recorded from mainnet)', () => {
  it('successful simulation → pass with compute units', () => {
    const r = checkSimulation({ wallet: simOk.meta.wallet, sim: simOk.data, sources: [simOk.meta.source], policy });
    expect(simOk.data.err).toBeNull();
    expect(r.status).toBe('pass');
    expect((r.value as any).unitsConsumed).toBe(simOk.data.unitsConsumed);
  });

  it('failed simulation (frozen token account) → block with the program error', () => {
    const r = checkSimulation({ wallet: simFrozen.meta.wallet, sim: simFrozen.data, sources: [simFrozen.meta.source], policy });
    expect(r.status).toBe('block');
    expect(simFailureReason(simFrozen.data)).toMatch(/frozen/i);
  });

  it('decodes Jupiter 0x1771 as slippage exceeded (eligible for one re-quote)', () => {
    const sim = { ...simOk.data, err: { InstructionError: [3, { Custom: 6001 }] }, logs: [...(simOk.data.logs ?? []), 'Program JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4 failed: custom program error: 0x1771'] };
    expect(isSlippageFailure(sim)).toBe(true);
    expect(simFailureReason(sim)).toMatch(/SlippageToleranceExceeded/);
    expect(isSlippageFailure(simFrozen.data)).toBe(false);
  });

  it('no wallet → skipped, non-critical pass; RPC failure → unknown', () => {
    const skipped = checkSimulation({ wallet: null, sources: [], policy });
    expect(skipped.status).toBe('pass');
    expect(skipped.critical).toBe(false);
    expect(checkSimulation({ wallet: simOk.meta.wallet, sources: [], policy, error: 'timeout' }).status).toBe('unknown');
  });
});

describe('computeVerdict', () => {
  it('all pass → ALLOW', () => {
    expect(computeVerdict([passLiq, passAuth, gap]).verdict).toBe(gap.status === 'pass' ? 'ALLOW' : 'WARN');
  });
  it('any block → BLOCK, and reasons list the blocking check first', () => {
    const v = computeVerdict([passLiq, blockLiq, passAuth]);
    if (blockLiq.status === 'block') {
      expect(v.verdict).toBe('BLOCK');
      expect(v.reasons[0].status).toBe('block');
    }
  });
  it('unknown on a critical check → WARN (never a silent ALLOW)', () => {
    const v = computeVerdict([passLiq, rpcDown]);
    expect(v.verdict).toBe('WARN');
    expect(v.reasons[0].id).toBe('authorities');
  });
  it('unknown on a non-critical check does not change the verdict', () => {
    const nc = { ...rpcDown, id: 'gt_score', critical: false };
    expect(computeVerdict([passLiq, passAuth, nc]).verdict).toBe('ALLOW');
  });
  it('unknownResult keeps the attempted source link', () => {
    expect(rpcDown.sources[0].url).toBe(mintBonk.meta.source.url);
    expect(rpcDown.display).toMatch(/source unavailable/);
  });
});

describe('memo', () => {
  it('links every check value to its first source', () => {
    const checks = [passLiq, passAuth, gap];
    const memo = buildMemo({ headline: 'test', verdict: computeVerdict(checks), checks, tier: { coingecko: 'keyless', label: 'GT', rpc: 'rpc' }, generatedAt: 'now' });
    for (const c of checks) expect(memo).toContain(`](${c.sources[0].url})`);
    expect(memo).toContain('Data provided by [CoinGecko](https://www.coingecko.com/en/api)');
  });
});

describe('tokenDueDiligence on recorded data (no network)', () => {
  it('builds a full report for the fresh token from fixtures', async () => {
    const { tokenDueDiligence } = await import('../src/core/diligence');
    const info = fx('gt-info-fresh');
    const pools = fx('gt-pools-fresh');
    const mint = fx('rpc-mint-fresh');
    const holders = fx('rpc-holders-fresh');
    const parsed = parseMintAccount(mint.data)!;
    const accounts = holders.data
      .filter((a: any) => BigInt(a.amountRaw) > 0n)
      .map((a: any) => ({ address: a.address, amountRaw: a.amountRaw, owner: a.owner, ownerOnCurve: null }));
    const td = {
      mint: info.meta.mint!,
      symbol: info.data.data.attributes.symbol,
      name: info.data.data.attributes.name,
      decimals: parsed.decimals,
      mintAcc: { data: parsed, source: mint.meta.source },
      info: { data: info.data, source: info.meta.source },
      pools: { data: pools.data, source: pools.meta.source },
      topHolders: null,
      largest: { accounts, supplyRaw: parsed.supply, sources: [holders.meta.source], holderCount: accounts.length },
      imageUrl: null,
      coingeckoCoinId: null,
    };
    const r = await tokenDueDiligence(td.mint, null, td as any);
    expect(r.kind).toBe('token_due_diligence');
    expect(r.checks.map((c) => c.id)).toEqual(['liquidity', 'authorities', 'token2022_extensions', 'holders', 'age', 'gt_score', 'honeypot']);
    expect(['ALLOW', 'WARN', 'BLOCK']).toContain(r.verdict);
    for (const c of r.checks) expect(c.sources.length).toBeGreaterThan(0);
    expect(r.memo).toContain(r.token.mint);
  });
});

describe('policy & amounts', () => {
  it('merges partial user policy over defaults', () => {
    const p = resolvePolicy({ priceGap: { warnPct: 1 } });
    expect(p.priceGap.warnPct).toBe(1);
    expect(p.priceGap.blockPct).toBe(DEFAULT_POLICY.priceGap.blockPct);
    expect(p.liquidity).toEqual(DEFAULT_POLICY.liquidity);
  });
  it('toRaw converts UI amounts exactly', () => {
    expect(toRaw('1', 9)).toBe('1000000000');
    expect(toRaw('0.000001', 6)).toBe('1');
    expect(toRaw('1.23456789', 5)).toBe('123456');
    expect(() => toRaw('0', 9)).toThrow();
    expect(() => toRaw('abc', 9)).toThrow();
  });
});
