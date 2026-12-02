import type { JupQuote } from '../jupiter';
import type { Policy } from '../policy';
import type { CheckResult, Source } from '../types';
import { fmtPct } from './util';

/** Jupiter's `priceImpactPct` is a fraction (0.0123 = 1.23%). */
export function checkPriceImpact(quote: JupQuote, quoteSource: Source, policy: Policy): CheckResult {
  const { warnPct, blockPct } = policy.priceImpact;
  const base = {
    id: 'price_impact',
    title: 'Price impact',
    critical: policy.criticalChecks.includes('price_impact'),
    threshold: `warn > ${warnPct}%, block > ${blockPct}%`,
    sources: [quoteSource],
  };
  const frac = Number(quote.priceImpactPct);
  if (!Number.isFinite(frac)) {
    return { ...base, status: 'unknown', value: null, display: 'unknown (source unavailable)', detail: 'Jupiter did not report a price impact for this route.' };
  }
  const pct = Math.abs(frac) * 100;
  const status = pct > blockPct ? 'block' : pct > warnPct ? 'warn' : 'pass';
  const hops = quote.routePlan?.length ?? 0;
  const venues = [...new Set((quote.routePlan ?? []).map((r) => r.swapInfo.label).filter(Boolean))].join(', ');
  const detail =
    status === 'pass'
      ? `This trade moves the price by ${fmtPct(pct)} along a ${hops}-hop route${venues ? ` (${venues})` : ''}.`
      : `This trade alone moves the price by ${fmtPct(pct)} — the pools on this route are thin for this size.`;
  return { ...base, status, value: { priceImpactPct: pct, hops, venues }, display: fmtPct(pct), detail };
}
