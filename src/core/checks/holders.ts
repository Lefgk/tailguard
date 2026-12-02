import type { CgTokenInfoAttrs, CgTopHolders } from '../coingecko';
import type { Policy } from '../policy';
import type { CheckResult, Source } from '../types';
import { fmtPct } from './util';

export interface LargestAccount {
  address: string;
  amountRaw: string;
  /** Owner of the token account (from getMultipleAccounts), if resolved. */
  owner: string | null;
  /** false = owner is a PDA (program-controlled: pool vault, bonding curve, locker). */
  ownerOnCurve: boolean | null;
}

export interface HoldersInput {
  mint: string;
  symbol: string;
  cg: CgTokenInfoAttrs | null;
  cgSource: Source | null;
  topHolders?: { data: CgTopHolders; source: Source } | null;
  rpc?: { accounts: LargestAccount[]; supplyRaw: string; sources: Source[]; holderCount?: number | null } | null;
  policy: Policy;
}

export function checkHolders(i: HoldersInput): CheckResult {
  const P = i.policy.holders;
  const trusted = i.policy.trustedMints[i.mint];
  const base = {
    id: 'holders',
    title: 'Holder concentration',
    subject: i.symbol,
    critical: i.policy.criticalChecks.includes('holders'),
    threshold: `top-10 share: warn > ${P.top10WarnPct}%, block > ${P.top10BlockPct}%`,
  };
  const grade = (pct: number) => (trusted ? 'pass' : pct > P.top10BlockPct ? 'block' : pct > P.top10WarnPct ? 'warn' : 'pass');
  const trustNote = trusted ? ` Treasury concentration is expected for ${trusted} (trusted issuer in policy).` : '';

  // 1) Paid: /top_holders
  const th = i.topHolders?.data?.data?.attributes?.holders;
  if (th && th.length) {
    const top = th.slice(0, 10);
    const pct = top.reduce((s, h) => s + Number(h.percentage || 0), 0);
    return {
      ...base,
      status: grade(pct),
      value: { top10Pct: pct, method: 'coingecko_top_holders', holders: top.map((h) => ({ address: h.address, label: h.label, pct: Number(h.percentage) })) },
      display: `top 10 hold ${fmtPct(pct, 1)}`,
      detail: `The 10 largest holders own ${fmtPct(pct, 1)} of supply (CoinGecko top holders${top[0]?.label ? `; #1 is ${top[0].label}` : ''}).${trustNote}`,
      sources: [i.topHolders!.source],
    };
  }
  // 2) CoinGecko token info distribution
  const t10 = i.cg?.holders?.distribution_percentage?.top_10;
  if (t10 != null && Number.isFinite(Number(t10))) {
    const pct = Number(t10);
    const count = i.cg?.holders?.count ?? null;
    return {
      ...base,
      status: grade(pct),
      value: { top10Pct: pct, holderCount: count, method: 'coingecko_token_info', distribution: i.cg?.holders?.distribution_percentage },
      display: `top 10 hold ${fmtPct(pct, 1)}${count ? ` · ${count.toLocaleString('en-US')} holders` : ''}`,
      detail: `The 10 largest holders own ${fmtPct(pct, 1)} of supply${count ? ` across ${count.toLocaleString('en-US')} holders` : ''}.${trustNote}`,
      sources: i.cgSource ? [i.cgSource] : [],
    };
  }
  // 3) RPC fallback: getTokenLargestAccounts (+ owners via getMultipleAccounts)
  if (i.rpc && i.rpc.accounts.length && BigInt(i.rpc.supplyRaw) > 0n) {
    const supply = Number(i.rpc.supplyRaw);
    const top = i.rpc.accounts.slice(0, 10);
    const pctAll = (top.reduce((s, a) => s + Number(a.amountRaw), 0) / supply) * 100;
    const wallets = i.rpc.accounts.filter((a) => a.ownerOnCurve !== false).slice(0, 10);
    const vaults = i.rpc.accounts.filter((a) => a.ownerOnCurve === false);
    const pctWallets = (wallets.reduce((s, a) => s + Number(a.amountRaw), 0) / supply) * 100;
    const vaultPct = (vaults.reduce((s, a) => s + Number(a.amountRaw), 0) / supply) * 100;
    return {
      ...base,
      status: grade(pctWallets),
      value: { top10Pct: pctWallets, top10PctInclProgramAccounts: pctAll, programOwnedPct: vaultPct, holderCount: i.rpc.holderCount ?? null, method: 'solana_rpc_largest_accounts', accounts: i.rpc.accounts.slice(0, 20) },
      display: `top 10 wallets hold ${fmtPct(pctWallets, 1)}${i.rpc.holderCount ? ` · ${i.rpc.holderCount.toLocaleString('en-US')} holders` : ''}`,
      detail: `CoinGecko has no holder data yet; on-chain${i.rpc.holderCount ? ` (${i.rpc.holderCount.toLocaleString('en-US')} token accounts with a balance)` : ''}, the 10 largest wallet-owned accounts hold ${fmtPct(pctWallets, 1)} of supply (program-owned accounts such as pool vaults or bonding curves hold another ${fmtPct(vaultPct, 1)}).${trustNote}`,
      sources: [...i.rpc.sources, ...(i.cgSource ? [i.cgSource] : [])],
    };
  }
  return {
    ...base,
    status: 'unknown',
    value: null,
    display: 'unknown (source unavailable)',
    detail: 'Neither CoinGecko holder data nor the on-chain largest-accounts call was available.',
    sources: [...(i.cgSource ? [i.cgSource] : []), ...(i.rpc?.sources ?? [])],
  };
}
