import { cg } from './coingecko';
import { dataTier } from './config';
import { fmtUsd } from './checks/util';
import { tokenDueDiligence, type DiligenceReport } from './diligence';
import { errMsg } from './http';
import { resolvePolicy, type PolicyInput } from './policy';
import { isPubkey, sol } from './solana';
import { InputError, SourceError, type DataTier, type Source, type Verdict } from './types';

export interface WalletHoldingResult {
  mint: string;
  uiAmount: number;
  program: 'spl-token' | 'spl-token-2022';
  priceUsd: number | null;
  valueUsd: number | null;
  scanned: boolean;
  /** Why it was not scanned (no price, below top-N, error). */
  note?: string;
  report?: Pick<DiligenceReport, 'verdict' | 'summary' | 'reasons' | 'token' | 'checks'>;
}

export interface WalletScanReport {
  kind: 'wallet_risk_scan';
  wallet: string;
  solBalance: number | null;
  totals: { tokenAccounts: number; distinctMints: number; priced: number; scanned: number; valueUsdScanned: number };
  worstVerdict: Verdict | null;
  holdings: WalletHoldingResult[];
  sources: Source[];
  summary: string;
  tier: DataTier;
  generatedAt: string;
}

const RANK: Record<Verdict, number> = { BLOCK: 3, WARN: 2, ALLOW: 1 };

/**
 * Lists SPL holdings (Token + Token-2022) via getTokenAccountsByOwner, prices them with CoinGecko onchain,
 * then runs token due diligence on the `maxTokens` most valuable ones. Sorted by risk, then value.
 */
export async function walletRiskScan(wallet: string, opts: { maxTokens?: number; policy?: PolicyInput | string | null; onProgress?: (msg: string) => void } = {}): Promise<WalletScanReport> {
  wallet = typeof wallet === 'string' ? wallet.trim() : '';
  if (!isPubkey(wallet)) throw new InputError(`"${wallet}" is not a valid Solana public key`);
  const policy = resolvePolicy(opts.policy);
  const maxTokens = Number.isInteger(opts.maxTokens) && opts.maxTokens! > 0 ? opts.maxTokens! : 6;
  const sources: Source[] = [];

  const [accts, bal] = await Promise.all([sol.getTokenAccountsByOwner(wallet), sol.getBalance(wallet).catch(() => null)]);
  sources.push(accts.source);
  if (bal) sources.push(bal.source);

  // aggregate non-zero balances per mint
  const byMint = new Map<string, { uiAmount: number; program: WalletHoldingResult['program'] }>();
  for (const a of accts.data) {
    if (!(a.uiAmount > 0)) continue;
    const prev = byMint.get(a.mint);
    if (prev) prev.uiAmount += a.uiAmount;
    else byMint.set(a.mint, { uiAmount: a.uiAmount, program: a.program });
  }
  const mints = [...byMint.keys()];

  // price up to 90 mints (3 calls of 30) — enough for real wallets; spam-heavy wallets are capped and noted
  const prices: Record<string, number | null> = {};
  const toPrice = mints.slice(0, 90);
  for (let i = 0; i < toPrice.length; i += 30) {
    opts.onProgress?.(`pricing tokens ${i + 1}–${Math.min(i + 30, toPrice.length)} of ${toPrice.length}`);
    try {
      const r = await cg.tokenPrices(toPrice.slice(i, i + 30));
      Object.assign(prices, r.data);
      if (i === 0) sources.push(r.source);
    } catch (e) {
      if (e instanceof SourceError && i === 0) sources.push(e.source);
    }
  }

  const holdings: WalletHoldingResult[] = mints.map((mint) => {
    const h = byMint.get(mint)!;
    const p = prices[mint] ?? null;
    return { mint, uiAmount: h.uiAmount, program: h.program, priceUsd: p, valueUsd: p != null ? p * h.uiAmount : null, scanned: false };
  });
  holdings.sort((a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1));

  const targets = holdings.filter((h) => h.valueUsd != null).slice(0, maxTokens);
  for (const [n, h] of targets.entries()) {
    opts.onProgress?.(`due diligence ${n + 1}/${targets.length}: ${h.mint}`);
    try {
      const r = await tokenDueDiligence(h.mint, policy);
      h.scanned = true;
      h.report = { verdict: r.verdict, summary: r.summary, reasons: r.reasons, token: r.token, checks: r.checks };
    } catch (e) {
      h.note = `scan failed: ${errMsg(e)}`;
    }
  }
  for (const h of holdings) {
    if (h.scanned || h.note) continue;
    h.note = h.valueUsd == null ? (mints.indexOf(h.mint) >= 90 ? 'not priced (wallet has >90 tokens)' : 'no CoinGecko price — likely spam or dust') : `not scanned (only the top ${maxTokens} by value are scanned)`;
  }
  holdings.sort((a, b) => {
    const ra = a.report ? RANK[a.report.verdict] : 0;
    const rb = b.report ? RANK[b.report.verdict] : 0;
    if (ra !== rb) return rb - ra;
    return (b.valueUsd ?? -1) - (a.valueUsd ?? -1);
  });

  const scanned = holdings.filter((h) => h.scanned);
  const worst = scanned.reduce<Verdict | null>((w, h) => (!w || RANK[h.report!.verdict] > RANK[w] ? h.report!.verdict : w), null);
  const valueUsdScanned = scanned.reduce((s, h) => s + (h.valueUsd ?? 0), 0);
  const nBlock = scanned.filter((h) => h.report!.verdict === 'BLOCK').length;
  const nWarn = scanned.filter((h) => h.report!.verdict === 'WARN').length;
  return {
    kind: 'wallet_risk_scan',
    wallet,
    solBalance: bal ? bal.data.value / 1e9 : null,
    totals: { tokenAccounts: accts.data.length, distinctMints: mints.length, priced: holdings.filter((h) => h.priceUsd != null).length, scanned: scanned.length, valueUsdScanned },
    worstVerdict: worst,
    holdings,
    sources,
    summary: scanned.length
      ? `${scanned.length} of ${mints.length} tokens scanned (${fmtUsd(valueUsdScanned)}): ${nBlock} BLOCK, ${nWarn} WARN, ${scanned.length - nBlock - nWarn} ALLOW.`
      : mints.length
        ? `${mints.length} tokens found; none had a CoinGecko price to scan.`
        : 'No SPL or Token-2022 balances in this wallet.',
    tier: dataTier(),
    generatedAt: new Date().toISOString(),
  };
}
