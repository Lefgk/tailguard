import type { CgPoolList } from '../coingecko';
import type { Policy } from '../policy';
import type { CheckResult, Source } from '../types';
import { fmtPct, fmtUsd, worst } from './util';

export interface LiquidityInput {
  mint: string;
  symbol: string;
  pools: CgPoolList;
  /** USD value of the trade (from CoinGecko prices); null for token-only due diligence. */
  tradeUsd: number | null;
  source: Source;
  policy: Policy;
}

export function checkLiquidity(i: LiquidityInput): CheckResult {
  const L = i.policy.liquidity;
  const id = `solana_${i.mint}`;
  const pools = (i.pools.data ?? []).filter((p) => p.relationships?.base_token?.data?.id === id || p.relationships?.quote_token?.data?.id === id);
  const withReserve = pools
    .map((p) => ({ address: p.attributes.address, name: p.attributes.name, reserveUsd: Number(p.attributes.reserve_in_usd ?? 0), dex: p.relationships?.dex?.data?.id ?? null }))
    .filter((p) => Number.isFinite(p.reserveUsd))
    .sort((a, b) => b.reserveUsd - a.reserveUsd);
  const totalUsd = withReserve.reduce((s, p) => s + p.reserveUsd, 0);
  const deepest = withReserve[0] ?? null;
  const tradePct = i.tradeUsd != null && deepest && deepest.reserveUsd > 0 ? (i.tradeUsd / deepest.reserveUsd) * 100 : null;

  const sTotal = totalUsd < L.minTotalUsdBlock ? 'block' : totalUsd < L.minTotalUsdWarn ? 'warn' : 'pass';
  const sTrade =
    tradePct == null ? 'pass' : tradePct > L.tradePctOfDeepestPoolBlock ? 'block' : tradePct > L.tradePctOfDeepestPoolWarn ? 'warn' : 'pass';
  const status = worst(sTotal, sTrade);

  let detail: string;
  if (!withReserve.length) detail = `CoinGecko lists no pools for ${i.symbol}, so there is no visible liquidity to trade against.`;
  else {
    detail = `${withReserve.length} pool${withReserve.length > 1 ? 's hold' : ' holds'} ${fmtUsd(totalUsd)} in total; the deepest (${deepest!.name}${deepest!.dex ? ` on ${deepest!.dex}` : ''}) holds ${fmtUsd(deepest!.reserveUsd)}.`;
    if (tradePct != null) detail += ` Your trade is ${fmtPct(tradePct)} of that pool.`;
    if (sTotal !== 'pass') detail += ` That is below the ${fmtUsd(sTotal === 'block' ? L.minTotalUsdBlock : L.minTotalUsdWarn)} policy floor.`;
  }

  return {
    id: 'liquidity',
    title: 'Liquidity',
    subject: i.symbol,
    critical: i.policy.criticalChecks.includes('liquidity'),
    status,
    value: { totalReserveUsd: totalUsd, poolCount: withReserve.length, deepestPool: deepest, tradeUsd: i.tradeUsd, tradePctOfDeepestPool: tradePct },
    display: tradePct != null ? `${fmtUsd(totalUsd)} total · trade = ${fmtPct(tradePct)} of deepest pool` : `${fmtUsd(totalUsd)} across ${withReserve.length} pool${withReserve.length === 1 ? '' : 's'}`,
    threshold: `total: warn < ${fmtUsd(L.minTotalUsdWarn)}, block < ${fmtUsd(L.minTotalUsdBlock)}; trade/deepest pool: warn > ${L.tradePctOfDeepestPoolWarn}%, block > ${L.tradePctOfDeepestPoolBlock}%`,
    detail,
    sources: [i.source],
  };
}
