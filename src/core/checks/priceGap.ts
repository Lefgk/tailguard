import type { JupQuote } from '../jupiter';
import type { Policy } from '../policy';
import type { CheckResult, Source } from '../types';
import { fmtPct, fmtUsd, toUi } from './util';

export interface PriceGapInput {
  quote: JupQuote;
  inDecimals: number;
  outDecimals: number;
  inSymbol: string;
  outSymbol: string;
  inPriceUsd: number | null;
  outPriceUsd: number | null;
  quoteSource: Source;
  priceSources: Source[];
  policy: Policy;
}

/**
 * Compares the USD value going in vs the USD value coming out of a Jupiter quote, valued at CoinGecko onchain prices.
 * gap > 0 means you receive less than the market value of what you pay.
 */
export function checkPriceGap(i: PriceGapInput): CheckResult {
  const { warnPct, blockPct } = i.policy.priceGap;
  const base = {
    id: 'price_gap',
    title: 'Quote vs market price',
    subject: `${i.inSymbol}→${i.outSymbol}`,
    critical: i.policy.criticalChecks.includes('price_gap'),
    threshold: `warn > ${warnPct}%, block > ${blockPct}%`,
  };
  const sources = [i.quoteSource, ...i.priceSources];
  const missing = [i.inPriceUsd == null ? i.inSymbol : null, i.outPriceUsd == null ? i.outSymbol : null].filter(Boolean);
  if (missing.length) {
    return {
      ...base,
      status: 'unknown',
      value: null,
      display: 'unknown (source unavailable)',
      detail: `CoinGecko returned no USD price for ${missing.join(' and ')}, so the quote cannot be compared to market.`,
      sources,
    };
  }
  const inUi = toUi(i.quote.inAmount, i.inDecimals);
  const outUi = toUi(i.quote.outAmount, i.outDecimals);
  const inUsd = inUi * i.inPriceUsd!;
  const outUsd = outUi * i.outPriceUsd!;
  const gapPct = ((inUsd - outUsd) / inUsd) * 100;
  const impliedOutPriceUsd = inUsd / outUi;
  let status: CheckResult['status'] = 'pass';
  let detail: string;
  if (gapPct > blockPct) {
    status = 'block';
    detail = `You would receive ${fmtUsd(outUsd)} of ${i.outSymbol} for ${fmtUsd(inUsd)} of ${i.inSymbol}: ${fmtPct(gapPct)} below market.`;
  } else if (gapPct > warnPct) {
    status = 'warn';
    detail = `The quote is ${fmtPct(gapPct)} worse than CoinGecko market prices (${fmtUsd(outUsd)} out for ${fmtUsd(inUsd)} in).`;
  } else if (gapPct < -warnPct) {
    status = 'warn';
    detail = `The quote is ${fmtPct(-gapPct)} better than CoinGecko market prices, which usually means one price is stale or thinly traded.`;
  } else {
    detail = `The quote is within ${fmtPct(Math.abs(gapPct))} of CoinGecko market prices (${fmtUsd(inUsd)} in → ${fmtUsd(outUsd)} out).`;
  }
  return {
    ...base,
    status,
    value: { gapPct, inUsd, outUsd, inPriceUsd: i.inPriceUsd, outPriceUsd: i.outPriceUsd, impliedOutPriceUsd, inUi, outUi },
    display: fmtPct(gapPct),
    detail,
    sources,
  };
}
