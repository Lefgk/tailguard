// Mirrors the JSON returned by the core library (src/core). Kept separate so the web bundle has no Node deps.
export type Status = 'pass' | 'warn' | 'block' | 'unknown';
export type Verdict = 'ALLOW' | 'WARN' | 'BLOCK';

export interface Source {
  kind: 'coingecko' | 'geckoterminal' | 'jupiter' | 'solana-rpc';
  label: string;
  url: string;
  method?: string;
}
export interface CheckResult {
  id: string;
  title: string;
  subject?: string;
  status: Status;
  value: any;
  display: string;
  threshold: string;
  detail: string;
  critical: boolean;
  sources: Source[];
}
export interface Reason {
  id: string;
  title: string;
  subject?: string;
  status: Status;
  detail: string;
}
export interface DataTier {
  coingecko: 'pro' | 'demo' | 'keyless';
  label: string;
  rpc: string;
}
export interface PreflightReport {
  kind: 'preflight_swap';
  verdict: Verdict;
  summary: string;
  reasons: Reason[];
  request: { inputMint: string; outputMint: string; amount: string; wallet: string | null; slippageBps: number };
  tokens: { in: { mint: string; symbol: string; decimals: number | null; priceUsd: number | null }; out: { mint: string; symbol: string; decimals: number | null; priceUsd: number | null } };
  trade: { inUi: number; outUi: number | null; tradeUsd: number | null; minOutUi: number | null };
  quote: { url: string; outAmount: string; priceImpactPct: string; route: string[] } | null;
  simulation: CheckResult | null;
  checks: CheckResult[];
  memo: string;
  tier: DataTier;
  generatedAt: string;
}
export interface DiligenceReport {
  kind: 'token_due_diligence';
  verdict: Verdict;
  summary: string;
  reasons: Reason[];
  token: {
    mint: string;
    symbol: string;
    name: string;
    decimals: number | null;
    program: string | null;
    priceUsd: number | null;
    priceSource: Source | null;
    imageUrl: string | null;
    coingeckoCoinId: string | null;
    links: { geckoterminal: string; explorer: string; coingecko: string | null };
  };
  checks: CheckResult[];
  memo: string;
  tier: DataTier;
  generatedAt: string;
}
export interface WalletHolding {
  mint: string;
  uiAmount: number;
  program: string;
  priceUsd: number | null;
  valueUsd: number | null;
  scanned: boolean;
  note?: string;
  report?: Pick<DiligenceReport, 'verdict' | 'summary' | 'reasons' | 'token' | 'checks'>;
}
export interface WalletScanReport {
  kind: 'wallet_risk_scan';
  wallet: string;
  solBalance: number | null;
  totals: { tokenAccounts: number; distinctMints: number; priced: number; scanned: number; valueUsdScanned: number };
  worstVerdict: Verdict | null;
  holdings: WalletHolding[];
  sources: Source[];
  summary: string;
  tier: DataTier;
  generatedAt: string;
}
export interface ScoutItem {
  mint: string;
  symbol: string;
  name: string;
  origin: string;
  pool: { address: string; name: string; dex: string | null; createdAt: string | null; reserveUsd: number; url: string };
  verdict: Verdict;
  summary: string;
  reasons: Reason[];
  checks: CheckResult[];
  memo: string;
}
export interface ScoutBrief {
  kind: 'scout_brief';
  generatedAt: string;
  tier: DataTier;
  probe: { inputMint: string; amountSol: number };
  counts: { candidates: number; screened: number; BLOCK: number; WARN: number; ALLOW: number };
  feedSources: Source[];
  items: ScoutItem[];
  empty?: boolean;
}
export interface TokenCandidate {
  mint: string;
  symbol: string;
  name: string;
  reserveUsd: number;
  pool: string;
}
