import type { DataTier, DiligenceReport, PreflightReport, ScoutBrief, TokenCandidate, WalletScanReport } from './types';

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  const body = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!res.ok || body?.error) throw new Error(body?.error ?? `HTTP ${res.status}`);
  return body as T;
}

export const api = {
  health: () => call<{ ok: boolean; tier: DataTier }>('/api/health'),
  preflight: (b: { inputMint: string; outputMint: string; amount: string; wallet?: string; slippageBps?: number }) =>
    call<PreflightReport>('/api/preflight', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }),
  token: (mint: string) => call<DiligenceReport>(`/api/token/${encodeURIComponent(mint)}`),
  wallet: (addr: string, max = 6) => call<WalletScanReport>(`/api/wallet/${encodeURIComponent(addr)}?max=${max}`),
  scoutLatest: () => call<ScoutBrief>('/api/scout/latest'),
  scoutRun: (limit = 6) => call<ScoutBrief>('/api/scout/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ limit }) }),
  search: (q: string) => call<{ candidates: TokenCandidate[] }>(`/api/search?q=${encodeURIComponent(q)}`),
};

export const PRESETS: { symbol: string; mint: string }[] = [
  { symbol: 'SOL', mint: 'So11111111111111111111111111111111111111112' },
  { symbol: 'USDC', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' },
  { symbol: 'BONK', mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263' },
  { symbol: 'JUP', mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN' },
  { symbol: 'WIF', mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm' },
];
