import type { CheckResult, Verdict } from './types';

export interface VerdictResult {
  verdict: Verdict;
  /** Checks that drove the verdict (blocking, warning, or critical unknowns). */
  reasons: { id: string; title: string; subject?: string; status: CheckResult['status']; detail: string }[];
  counts: Record<CheckResult['status'], number>;
}

/**
 * Verdict = worst check. block → BLOCK; warn → WARN; `unknown` on a critical check → WARN (never a silent pass).
 * Unknown on a non-critical check is reported but does not change the verdict.
 */
export function computeVerdict(checks: CheckResult[]): VerdictResult {
  const counts = { pass: 0, warn: 0, block: 0, unknown: 0 };
  for (const c of checks) counts[c.status]++;
  const blocking = checks.filter((c) => c.status === 'block');
  const warning = checks.filter((c) => c.status === 'warn' || (c.status === 'unknown' && c.critical));
  const pick = (c: CheckResult) => ({ id: c.id, title: c.title, subject: c.subject, status: c.status, detail: c.detail });
  if (blocking.length) return { verdict: 'BLOCK', reasons: [...blocking, ...warning].map(pick), counts };
  if (warning.length) return { verdict: 'WARN', reasons: warning.map(pick), counts };
  return { verdict: 'ALLOW', reasons: [], counts };
}
