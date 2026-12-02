/** Tiny fetch layer: in-memory TTL cache, per-host pacing, retry with backoff on 429/5xx/network errors. */

interface CacheEntry {
  expires: number;
  value: unknown;
}
const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();

/** Minimum spacing between requests per host (ms). Keyless GeckoTerminal is ~30 req/min. */
const gates = new Map<string, { next: number; spacing: number }>();

export function setHostSpacing(host: string, spacingMs: number): void {
  const g = gates.get(host);
  if (g) g.spacing = spacingMs;
  else gates.set(host, { next: 0, spacing: spacingMs });
}

/** Sliding-window limits per host: at most `perMinute` requests in any 60 s window (keyless GeckoTerminal: 10/min). */
const windows = new Map<string, { perMinute: number; stamps: number[] }>();
export function setHostRate(host: string, perMinute: number): void {
  const w = windows.get(host);
  if (w) w.perMinute = perMinute;
  else windows.set(host, { perMinute, stamps: [] });
}

async function pace(host: string): Promise<void> {
  const g = gates.get(host);
  if (g && g.spacing > 0) {
    const now = Date.now();
    const at = Math.max(now, g.next);
    g.next = at + g.spacing;
    if (at > now) await sleep(at - now);
  }
  const w = windows.get(host);
  if (!w) return;
  for (;;) {
    const now = Date.now();
    w.stamps = w.stamps.filter((t) => now - t < 60_000);
    if (w.stamps.length < w.perMinute) {
      w.stamps.push(now);
      return;
    }
    await sleep(w.stamps[0] + 60_000 - now + 50);
  }
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export interface FetchJsonOptions {
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: unknown;
  /** Cache TTL in ms (0 = no cache). Default 45s for GET, 0 for POST. */
  ttlMs?: number;
  retries?: number;
  timeoutMs?: number;
  /** Treat these statuses as final (no retry), e.g. 404. */
}

export async function fetchJson<T = any>(url: string, opts: FetchJsonOptions = {}): Promise<T> {
  const method = opts.method ?? 'GET';
  const bodyStr = opts.body === undefined ? undefined : JSON.stringify(opts.body);
  const ttl = opts.ttlMs ?? (method === 'GET' ? 45_000 : 0);
  const key = `${method} ${url} ${bodyStr ?? ''}`;
  if (ttl > 0) {
    const hit = cache.get(key);
    if (hit && hit.expires > Date.now()) return hit.value as T;
    const pending = inflight.get(key);
    if (pending) return pending as Promise<T>;
  }
  const p = doFetch<T>(url, method, opts, bodyStr).then((v) => {
    if (ttl > 0) cache.set(key, { expires: Date.now() + ttl, value: v });
    return v;
  });
  if (ttl > 0) {
    inflight.set(key, p);
    p.finally(() => inflight.delete(key)).catch(() => {});
  }
  return p;
}

async function doFetch<T>(url: string, method: string, opts: FetchJsonOptions, bodyStr?: string): Promise<T> {
  const retries = opts.retries ?? 4;
  const host = new URL(url).host;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    await pace(host);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 15_000);
    try {
      const res = await fetch(url, {
        method,
        headers: {
          accept: 'application/json',
          ...(bodyStr ? { 'content-type': 'application/json' } : {}),
          'user-agent': 'tailguard/0.1 (+https://github.com/)',
          ...opts.headers,
        },
        body: bodyStr,
        signal: ctrl.signal,
      });
      const text = await res.text();
      if (res.ok) {
        try {
          return JSON.parse(text) as T;
        } catch {
          throw new HttpError(`invalid JSON from ${host}`, res.status, text.slice(0, 200));
        }
      }
      const err = new HttpError(`HTTP ${res.status} from ${host}`, res.status, text.slice(0, 300));
      if (res.status === 429 || res.status >= 500) {
        lastErr = err;
        if (attempt < retries) {
          const ra = Number(res.headers.get('retry-after'));
          // 429: public APIs use ~1-minute windows, so back off harder (2s, 4.4s, 9.7s, 20s)
          const backoff = res.status === 429 ? Math.min(2000 * 2.2 ** attempt, 20_000) : 800 * 2 ** attempt;
          const wait = Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 20_000) : backoff;
          await sleep(wait + Math.random() * 250);
          continue;
        }
      }
      throw err;
    } catch (e) {
      if (e instanceof HttpError && e.status !== 429 && e.status < 500) throw e;
      lastErr = e;
      if (attempt < retries) {
        await sleep(800 * 2 ** attempt + Math.random() * 250);
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }
  if (lastErr instanceof Error) throw lastErr;
  throw new Error(String(lastErr));
}

export function clearHttpCache(): void {
  cache.clear();
}

export function errMsg(e: unknown): string {
  if (e instanceof HttpError) return e.status === 429 ? 'rate limited (HTTP 429)' : e.message;
  if (e instanceof Error) return e.name === 'AbortError' ? 'timeout' : e.message;
  return String(e);
}
