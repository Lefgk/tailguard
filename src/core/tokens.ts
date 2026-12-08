import { cg, mintFromId, includedToken } from './coingecko';
import { isPubkey, WSOL } from './solana';
import { InputError } from './types';

/** Presets — mints verified on-chain and against CoinGecko onchain token endpoints. */
export const PRESETS: Record<string, { mint: string; symbol: string; name: string }> = {
  SOL: { mint: WSOL, symbol: 'SOL', name: 'Solana (wrapped)' },
  USDC: { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', name: 'USD Coin' },
  USDT: { mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', symbol: 'USDT', name: 'Tether USD' },
  BONK: { mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk' },
  JUP: { mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: 'Jupiter' },
  WIF: { mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm', symbol: 'WIF', name: 'dogwifhat' },
};

/** Accepts a mint address or a preset symbol. Free-text symbols are NOT auto-resolved (spoofed tickers are common). */
export function resolveMint(input: unknown): string {
  if (typeof input !== 'string' || !input.trim()) throw new InputError(`a token mint is required (full mint address or a preset: ${Object.keys(PRESETS).join(', ')})`);
  const s = input.trim();
  const preset = PRESETS[s.toUpperCase()];
  if (preset) return preset.mint;
  if (isPubkey(s)) return s;
  throw new InputError(`"${s}" is not a mint address or a preset (${Object.keys(PRESETS).join(', ')}). Use the full mint address.`);
}

export function presetSymbol(mint: string): string | undefined {
  return Object.values(PRESETS).find((p) => p.mint === mint)?.symbol;
}

export interface TokenCandidate {
  mint: string;
  symbol: string;
  name: string;
  reserveUsd: number;
  pool: string;
}

/** Token search for UI pickers via CoinGecko onchain pool search. Always returns full mints so users can verify. */
export async function searchTokens(query: string): Promise<{ candidates: TokenCandidate[]; source: import('./types').Source }> {
  const r = await cg.searchPools(query);
  const byMint = new Map<string, TokenCandidate>();
  for (const p of r.data.data ?? []) {
    for (const rel of [p.relationships.base_token.data.id, p.relationships.quote_token.data.id]) {
      const t = includedToken(r.data, rel);
      const mint = mintFromId(rel);
      if (!t) continue;
      if (!t.attributes.symbol.toLowerCase().includes(query.toLowerCase()) && !t.attributes.name.toLowerCase().includes(query.toLowerCase()) && mint !== query)
        continue;
      const reserve = Number(p.attributes.reserve_in_usd ?? 0);
      const prev = byMint.get(mint);
      if (!prev) byMint.set(mint, { mint, symbol: t.attributes.symbol, name: t.attributes.name, reserveUsd: reserve, pool: p.attributes.address });
      else prev.reserveUsd += reserve;
    }
  }
  return { candidates: [...byMint.values()].sort((a, b) => b.reserveUsd - a.reserveUsd).slice(0, 10), source: r.source };
}
