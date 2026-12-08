import type { DataTier, DiligenceReport, PreflightReport, ScoutBrief, TokenCandidate, WalletScanReport } from './types';

/** Message for a non-JSON error response (e.g. a platform timeout page). */
function httpMessage(status: number): string {
  if (status === 504 || status === 524) return 'The server timed out waiting for CoinGecko / Jupiter / Solana RPC (keyless tiers are rate-limited). Try again in a minute.';
  if (status === 429) return 'Rate limited. Wait a minute and try again.';
  if (status >= 500) return `The TailGuard API is unavailable (HTTP ${status}). Is the API server running?`;
  return `HTTP ${status}`;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new Error('Could not reach the TailGuard API. Check your connection (locally: is `pnpm api` running?).');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || body.error) throw new Error(body?.error ?? httpMessage(res.status));
  return body as T;
}

export const api = {
  health: () => call<{ ok: boolean; tier: DataTier }>('/api/health'),
  preflight: (b: { inputMint: string; outputMint: string; amount: string; wallet?: string; slippageBps?: number | string }) =>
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
