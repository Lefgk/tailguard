import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { CoinGeckoTier, DataTier } from './types';

let loaded = false;
/** Loads ./.env if present (Node 22 built-in). Values are never logged. */
export function loadEnv(): void {
  if (loaded) return;
  loaded = true;
  const p = resolve(process.cwd(), '.env');
  if (existsSync(p)) {
    try {
      process.loadEnvFile(p);
    } catch {
      /* ignore malformed .env */
    }
  }
}

export interface Config {
  cgKey?: string;
  cgTier: CoinGeckoTier;
  /** Base for onchain endpoints (`/networks/...`, `/simple/networks/...`). */
  onchainBase: string;
  /** Base for non-onchain CoinGecko endpoints (`/simple/price`). */
  coinsBase: string;
  rpcUrl: string;
  jupiterBase: string;
  jupiterKey?: string;
}

export function getConfig(): Config {
  loadEnv();
  const key = process.env.COINGECKO_API_KEY?.trim() || undefined;
  const tierEnv = (process.env.COINGECKO_API_TIER || 'pro').trim().toLowerCase();
  let cgTier: CoinGeckoTier = 'keyless';
  if (key) cgTier = tierEnv === 'demo' ? 'demo' : 'pro';
  const onchainBase =
    cgTier === 'pro'
      ? 'https://pro-api.coingecko.com/api/v3/onchain'
      : cgTier === 'demo'
        ? 'https://api.coingecko.com/api/v3/onchain'
        : 'https://api.geckoterminal.com/api/v2';
  const coinsBase = cgTier === 'pro' ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3';
  return {
    cgKey: key,
    cgTier,
    onchainBase,
    coinsBase,
    rpcUrl: process.env.SOLANA_RPC_URL?.trim() || 'https://api.mainnet-beta.solana.com',
    jupiterBase: (process.env.JUPITER_API_URL?.trim() || 'https://lite-api.jup.ag/swap/v1').replace(/\/$/, ''),
    jupiterKey: process.env.JUPITER_API_KEY?.trim() || undefined,
  };
}

export function tierLabel(t: CoinGeckoTier): string {
  return t === 'pro'
    ? 'CoinGecko Pro API (pro-api.coingecko.com)'
    : t === 'demo'
      ? 'CoinGecko Demo API (api.coingecko.com)'
      : 'GeckoTerminal public API by CoinGecko (keyless)';
}

/** RPC host only — never the full URL, which may embed an API key. */
export function rpcLabel(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return 'custom RPC';
  }
}

export function dataTier(): DataTier {
  const c = getConfig();
  return { coingecko: c.cgTier, label: tierLabel(c.cgTier), rpc: rpcLabel(c.rpcUrl) };
}
