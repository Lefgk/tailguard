export type Status = 'pass' | 'warn' | 'block' | 'unknown';
export type Verdict = 'ALLOW' | 'WARN' | 'BLOCK';
export type SourceKind = 'coingecko' | 'geckoterminal' | 'jupiter' | 'solana-rpc';

/** Where a number came from. `url` is always a reproducible link (API endpoint or explorer page). Never contains a key. */
export interface Source {
  kind: SourceKind;
  label: string;
  url: string;
  /** JSON-RPC method for Solana sources (the url then points at an explorer page for the account). */
  method?: string;
}

export interface CheckResult {
  id: string;
  title: string;
  /** Token symbol / mint the check is about, when it is token-specific. */
  subject?: string;
  status: Status;
  /** Machine-readable value (number, object or null when unknown). */
  value: unknown;
  /** Human readable value, e.g. "1.84%". */
  display: string;
  /** Human readable threshold from the policy, e.g. "warn > 2%, block > 5%". */
  threshold: string;
  /** One short plain-language sentence. */
  detail: string;
  critical: boolean;
  sources: Source[];
}

export type CoinGeckoTier = 'pro' | 'demo' | 'keyless';

export interface DataTier {
  coingecko: CoinGeckoTier;
  /** Human label, e.g. "CoinGecko Pro API" or "GeckoTerminal public API (keyless)". */
  label: string;
  rpc: string;
}

export class SourceError extends Error {
  constructor(
    message: string,
    public source: Source,
    public status?: number,
  ) {
    super(message);
    this.name = 'SourceError';
  }
}

/** Bad caller input (invalid mint, amount, slippage…). The HTTP API maps it to 400; anything else is an upstream failure (502). */
export class InputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InputError';
  }
}

export interface Fetched<T> {
  data: T;
  source: Source;
}
