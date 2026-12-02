import type { CgPoolList, CgTokenInfoAttrs } from '../coingecko';
import type { Policy } from '../policy';
import type { CheckResult, Source } from '../types';
import { fmtHours } from './util';

/** Token age, approximated by the creation time of the oldest pool CoinGecko lists for the token. */
export function checkAge(i: { mint: string; symbol: string; pools: CgPoolList; source: Source; policy: Policy; now?: number }): CheckResult {
  const P = i.policy.age;
  const now = i.now ?? Date.now();
  const id = `solana_${i.mint}`;
  const times = (i.pools.data ?? [])
    .filter((p) => p.relationships?.base_token?.data?.id === id || p.relationships?.quote_token?.data?.id === id)
    .map((p) => ({ t: p.attributes.pool_created_at ? Date.parse(p.attributes.pool_created_at) : NaN, name: p.attributes.name, address: p.attributes.address, reserve: Number(p.attributes.reserve_in_usd ?? 0) }))
    .filter((x) => Number.isFinite(x.t));
  const base = {
    id: 'age',
    title: 'Token / pool age',
    subject: i.symbol,
    critical: i.policy.criticalChecks.includes('age'),
    threshold: `warn < ${P.warnBelowHours} h${P.blockBelowHours > 0 ? `, block < ${P.blockBelowHours} h` : ''}`,
    sources: [i.source],
  };
  if (!times.length) return { ...base, status: 'unknown', value: null, display: 'unknown (no pool creation time)', detail: 'CoinGecko lists no pool creation time for this token.' };
  const oldest = times.reduce((a, b) => (b.t < a.t ? b : a));
  const deepest = times.reduce((a, b) => (b.reserve > a.reserve ? b : a));
  const ageH = (now - oldest.t) / 3.6e6;
  const deepestAgeH = (now - deepest.t) / 3.6e6;
  const status = P.blockBelowHours > 0 && ageH < P.blockBelowHours ? 'block' : ageH < P.warnBelowHours ? 'warn' : 'pass';
  return {
    ...base,
    status,
    value: { oldestPoolCreatedAt: new Date(oldest.t).toISOString(), ageHours: ageH, deepestPoolAgeHours: deepestAgeH, oldestPool: oldest.address },
    display: `oldest pool ${fmtHours(ageH)} old`,
    detail:
      status === 'pass'
        ? `The oldest of its top pools on CoinGecko was created ${fmtHours(ageH)} ago (${oldest.name}).`
        : `Very new: its oldest listed pool was created only ${fmtHours(ageH)} ago (${oldest.name}). New tokens have little track record.`,
  };
}

export function checkGtScore(i: { symbol: string; cg: CgTokenInfoAttrs | null; source: Source | null; policy: Policy }): CheckResult {
  const P = i.policy.gtScore;
  const base = {
    id: 'gt_score',
    title: 'GeckoTerminal trust score',
    subject: i.symbol,
    critical: i.policy.criticalChecks.includes('gt_score'),
    threshold: `warn < ${P.warnBelow}${P.blockBelow > 0 ? `, block < ${P.blockBelow}` : ''} (0–100)`,
    sources: i.source ? [i.source] : [],
  };
  const s = i.cg?.gt_score;
  if (s == null || !Number.isFinite(Number(s))) return { ...base, status: 'unknown', value: null, display: 'not scored yet', detail: 'CoinGecko has not assigned a GT score to this token yet.' };
  const n = Number(s);
  const status = P.blockBelow > 0 && n < P.blockBelow ? 'block' : n < P.warnBelow ? 'warn' : 'pass';
  return {
    ...base,
    status,
    value: { gtScore: n, details: i.cg?.gt_score_details ?? null, verified: i.cg?.gt_verified ?? null },
    display: `${n.toFixed(1)} / 100`,
    detail: status === 'pass' ? `GT score ${n.toFixed(1)}/100 (pool, transactions, creation, info and holders).` : `Low GT score ${n.toFixed(1)}/100 — weak liquidity, activity, info or holder signals.`,
  };
}

export function checkHoneypot(i: { symbol: string; cg: CgTokenInfoAttrs | null; source: Source | null; policy: Policy }): CheckResult {
  const base = {
    id: 'honeypot',
    title: 'Honeypot flag',
    subject: i.symbol,
    critical: i.policy.criticalChecks.includes('honeypot'),
    threshold: `flagged → ${i.policy.honeypot.onTrue}`,
    sources: i.source ? [i.source] : [],
  };
  const v = i.cg?.is_honeypot;
  const s = v == null ? null : String(v).toLowerCase();
  if (s === 'true' || s === 'yes')
    return { ...base, status: i.policy.honeypot.onTrue, value: { isHoneypot: v }, display: 'FLAGGED', detail: 'CoinGecko flags this token as a honeypot — you may not be able to sell.' };
  if (s === 'false' || s === 'no') return { ...base, status: 'pass', value: { isHoneypot: v }, display: 'not flagged', detail: 'CoinGecko does not flag this token as a honeypot.' };
  return {
    ...base,
    status: 'unknown',
    value: { isHoneypot: v ?? null },
    display: 'unknown',
    detail: 'CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test.',
  };
}
