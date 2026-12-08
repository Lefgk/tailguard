import { InputError, SourceError, type CheckResult, type Source, type Status } from '../types';
import { errMsg } from '../http';

const RANK: Record<Status, number> = { pass: 0, unknown: 1, warn: 2, block: 3 };
export const worst = (...s: Status[]): Status => s.reduce((a, b) => (RANK[b] > RANK[a] ? b : a), 'pass' as Status);

export function fmtPct(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return 'n/a';
  const a = Math.abs(n);
  if (a !== 0 && a < 0.01) return n < 0 ? '>-0.01%' : '<0.01%';
  return `${n.toFixed(digits)}%`;
}

export function fmtUsd(n: number): string {
  if (!Number.isFinite(n)) return 'n/a';
  const a = Math.abs(n);
  if (a >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  if (a >= 1) return `$${n.toFixed(2)}`;
  if (a === 0) return '$0';
  // small prices: show significant digits
  return `$${n.toPrecision(4)}`;
}

export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return 'n/a';
  return n.toLocaleString('en-US', { maximumFractionDigits: n >= 100 ? 2 : 6 });
}

export function fmtHours(h: number): string {
  if (!Number.isFinite(h)) return 'n/a';
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 48) return `${h.toFixed(1)} h`;
  return `${(h / 24).toFixed(0)} days`;
}

export function sourceOf(e: unknown): Source[] {
  return e instanceof SourceError ? [e.source] : [];
}

/** Standard result for a check whose data source failed. Never passes silently. */
export function unknownResult(base: Omit<CheckResult, 'status' | 'value' | 'display' | 'detail' | 'sources'>, err: unknown, extraSources: Source[] = []): CheckResult {
  return {
    ...base,
    status: 'unknown',
    value: null,
    display: 'unknown (source unavailable)',
    detail: `Could not verify: ${errMsg(err)}.`,
    sources: [...sourceOf(err), ...extraSources],
  };
}

/** Raw integer string → UI number. */
export function toUi(raw: string | number | bigint, decimals: number): number {
  return Number(raw) / 10 ** decimals;
}

/** UI decimal string → raw integer string, exact (no float rounding). */
export function toRaw(ui: string | number, decimals: number): string {
  const s = typeof ui === 'number' ? (Number.isFinite(ui) ? ui.toFixed(Math.min(decimals, 12)) : '') : String(ui ?? '').trim();
  if (!/^\d*(\.\d*)?$/.test(s) || s === '' || s === '.') throw new InputError(`invalid amount "${ui}": use a positive decimal number, e.g. 1.5`);
  const [w, f = ''] = s.split('.');
  const frac = (f + '0'.repeat(decimals)).slice(0, decimals);
  const raw = BigInt((w || '0') + frac);
  if (raw <= 0n) throw new InputError(`amount must be > 0 (smallest unit is ${decimals ? `0.${'0'.repeat(decimals - 1)}1` : '1'})`);
  return raw.toString();
}

/** Integer in [min, max]; falls back to `dflt` when `v` is missing or not a number (e.g. `?max=abc`). */
export function clampInt(v: unknown, min: number, max: number, dflt: number): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  if (!Number.isFinite(n)) return dflt;
  return Math.min(Math.max(Math.trunc(n), min), max);
}
