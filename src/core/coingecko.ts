/**
 * CoinGecko client.
 *  - tier=pro   → https://pro-api.coingecko.com/api/v3/onchain  (header x-cg-pro-api-key)
 *  - tier=demo  → https://api.coingecko.com/api/v3/onchain      (header x-cg-demo-api-key)
 *  - no key     → https://api.geckoterminal.com/api/v2          (CoinGecko-owned, same onchain schema, keyless)
 * Keys are sent only as headers and never appear in returned source URLs.
 */
import { getConfig, type Config } from './config';
import { fetchJson, setHostSpacing, setHostRate, errMsg, HttpError } from './http';
import { SourceError, type Fetched, type Source } from './types';

const NET = 'solana';

function cfg(): Config {
  const c = getConfig();
  const host = new URL(c.onchainBase).host;
  // rate limits: keyless GeckoTerminal 10/min (we use 9), demo 30/min, pro (Analyst) 500/min
  setHostSpacing(host, c.cgTier === 'pro' ? 100 : 250);
  setHostRate(host, c.cgTier === 'pro' ? 450 : c.cgTier === 'demo' ? 28 : 9);
  const coinsHost = new URL(c.coinsBase).host;
  if (coinsHost !== host) setHostRate(coinsHost, c.cgTier === 'pro' ? 450 : 20);
  return c;
}

function headers(c: Config): Record<string, string> {
  if (!c.cgKey) return {};
  return c.cgTier === 'pro' ? { 'x-cg-pro-api-key': c.cgKey } : { 'x-cg-demo-api-key': c.cgKey };
}

function src(c: Config, url: string, label: string): Source {
  return { kind: c.cgTier === 'keyless' ? 'geckoterminal' : 'coingecko', label, url };
}

async function onchain<T>(path: string, label: string, ttlMs = 45_000): Promise<Fetched<T>> {
  const c = cfg();
  const url = `${c.onchainBase}${path}`;
  const source = src(c, url, label);
  try {
    const data = await fetchJson<T>(url, { headers: headers(c), ttlMs });
    return { data, source };
  } catch (e) {
    throw new SourceError(`${label}: ${errMsg(e)}`, source, e instanceof HttpError ? e.status : undefined);
  }
}

// ---------- response shapes (only fields we use; verified against live GeckoTerminal responses) ----------
export interface CgTokenInfoAttrs {
  address: string;
  name: string;
  symbol: string;
  decimals: number | null;
  coingecko_coin_id: string | null;
  gt_score: number | null;
  gt_score_details?: Record<string, number>;
  gt_verified?: boolean;
  holders?: {
    count: number | null;
    distribution_percentage?: Record<string, string | null> | null;
    last_updated?: string | null;
  } | null;
  mint_authority: string | null;
  freeze_authority: string | null;
  is_honeypot: boolean | string | null;
  image_url?: string | null;
  websites?: string[];
  twitter_handle?: string | null;
  telegram_handle?: string | null;
}
export interface CgTokenInfo {
  data: { id: string; type: string; attributes: CgTokenInfoAttrs };
}

export interface CgPool {
  id: string;
  type: 'pool';
  attributes: {
    address: string;
    name: string;
    pool_created_at: string | null;
    base_token_price_usd: string | null;
    quote_token_price_usd: string | null;
    reserve_in_usd: string | null;
    fdv_usd: string | null;
    market_cap_usd: string | null;
    volume_usd?: Record<string, string | null>;
    price_change_percentage?: Record<string, string | null>;
    transactions?: Record<string, { buys: number; sells: number; buyers?: number; sellers?: number }>;
    locked_liquidity_percentage?: string | null;
  };
  relationships: {
    base_token: { data: { id: string; type: string } };
    quote_token: { data: { id: string; type: string } };
    dex?: { data: { id: string; type: string } };
  };
}
export interface CgIncludedToken {
  id: string;
  type: 'token';
  attributes: { address: string; name: string; symbol: string; decimals?: number; image_url?: string | null; coingecko_coin_id?: string | null };
}
export interface CgPoolList {
  data: CgPool[];
  included?: CgIncludedToken[];
}
export interface CgTokenPrice {
  data: { id: string; type: string; attributes: { token_prices: Record<string, string | null> } };
}
export interface CgTopHolders {
  data: {
    attributes: {
      last_updated_at?: string;
      holders: { rank: number; address: string; label: string | null; amount: string; percentage: string; value: string | null }[];
    };
  };
}

export const mintFromId = (id: string) => id.replace(/^solana_/, '');

// ---------- endpoints ----------
export const cg = {
  tier: () => cfg().cgTier,

  /** GET /simple/networks/solana/token_price/{addresses} (≤30 addresses per call). */
  async tokenPrices(addresses: string[]): Promise<Fetched<Record<string, number | null>>> {
    const uniq = [...new Set(addresses)].slice(0, 30);
    const r = await onchain<CgTokenPrice>(
      `/simple/networks/${NET}/token_price/${uniq.join(',')}`,
      'CoinGecko onchain · token price (USD)',
      30_000,
    );
    const raw = r.data?.data?.attributes?.token_prices ?? {};
    const out: Record<string, number | null> = {};
    for (const a of uniq) {
      // GeckoTerminal keys are the exact (case-sensitive) addresses
      const v = raw[a];
      const n = v == null ? NaN : Number(v);
      out[a] = Number.isFinite(n) && n > 0 ? n : null;
    }
    return { data: out, source: r.source };
  },

  /** GET /networks/solana/tokens/{address}/info */
  tokenInfo(address: string) {
    return onchain<CgTokenInfo>(`/networks/${NET}/tokens/${address}/info`, 'CoinGecko onchain · token info', 120_000);
  },

  /** GET /networks/solana/tokens/{address}/pools (top pools, by liquidity/volume) */
  tokenPools(address: string) {
    return onchain<CgPoolList>(`/networks/${NET}/tokens/${address}/pools?include=base_token,quote_token`, 'CoinGecko onchain · top pools for token', 60_000);
  },

  /** GET /networks/solana/new_pools */
  newPools(page = 1) {
    return onchain<CgPoolList>(`/networks/${NET}/new_pools?include=base_token,quote_token&page=${page}`, 'CoinGecko onchain · new pools', 30_000);
  },

  /** GET /networks/solana/trending_pools */
  trendingPools(duration: '5m' | '1h' | '6h' | '24h' = '1h') {
    return onchain<CgPoolList>(
      `/networks/${NET}/trending_pools?include=base_token,quote_token&duration=${duration}`,
      'CoinGecko onchain · trending pools',
      30_000,
    );
  },

  /** GET /search/pools?query=&network=solana */
  searchPools(query: string) {
    return onchain<CgPoolList>(
      `/search/pools?query=${encodeURIComponent(query)}&network=${NET}&include=base_token,quote_token`,
      'CoinGecko onchain · search pools',
      300_000,
    );
  },

  /** PAID (Analyst+): GET /networks/solana/tokens/{address}/top_holders */
  async topHolders(address: string, holders = 10) {
    if (cfg().cgTier !== 'pro') throw new Error('top_holders requires a paid (pro-tier) CoinGecko key');
    return onchain<CgTopHolders>(`/networks/${NET}/tokens/${address}/top_holders?holders=${holders}`, 'CoinGecko onchain · top holders (paid)', 300_000);
  },

  /** PAID (Analyst+): GET /pools/megafilter — used by the scout to pre-filter fresh Solana pools. */
  async megafilter(params: Record<string, string | number>) {
    if (cfg().cgTier !== 'pro') throw new Error('megafilter requires a paid (pro-tier) CoinGecko key');
    const qs = new URLSearchParams({ networks: NET, include: 'base_token,quote_token', ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
    return onchain<CgPoolList>(`/pools/megafilter?${qs}`, 'CoinGecko onchain · pools megafilter (paid)', 30_000);
  },

  /** GET /simple/price?ids=&vs_currencies=usd (works keyless on api.coingecko.com). */
  async simplePrice(ids: string[]): Promise<Fetched<Record<string, number | null>>> {
    const c = cfg();
    const url = `${c.coinsBase}/simple/price?ids=${ids.map(encodeURIComponent).join(',')}&vs_currencies=usd`;
    const source: Source = { kind: 'coingecko', label: 'CoinGecko · simple price (USD)', url };
    try {
      const raw = await fetchJson<Record<string, { usd?: number }>>(url, { headers: headers(c), ttlMs: 60_000 });
      const out: Record<string, number | null> = {};
      for (const id of ids) out[id] = raw[id]?.usd ?? null;
      return { data: out, source };
    } catch (e) {
      throw new SourceError(`simple price: ${errMsg(e)}`, source);
    }
  },
};

export function includedToken(list: CgPoolList, id: string): CgIncludedToken | undefined {
  return list.included?.find((t) => t.id === id);
}
