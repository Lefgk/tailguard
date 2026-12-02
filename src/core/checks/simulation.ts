import type { Policy } from '../policy';
import type { SimulationValue } from '../solana';
import type { CheckResult, Source } from '../types';
import { fmtNum } from './util';

export interface BalanceDelta {
  label: string;
  mint: string;
  account: string;
  pre: number | null;
  post: number | null;
  delta: number | null;
}

export interface SimulationInput {
  wallet?: string | null;
  sim?: SimulationValue | null;
  deltas?: BalanceDelta[];
  sources: Source[];
  policy: Policy;
  /** Set when building or simulating failed for a data-source reason (not a tx failure). */
  error?: string;
}

/** Extracts a short human reason from simulation logs / err. */
export function simFailureReason(sim: SimulationValue): string {
  const logs = sim.logs ?? [];
  // Prefer the program's own error message ("Program log: Error: Account is frozen") over generic "failed: custom program error".
  const errLine =
    logs.find((l) => /^Program log: (Error|AnchorError)/i.test(l)) ?? [...logs].reverse().find((l) => /Error|failed|insufficient/i.test(l));
  if (errLine) return errLine.replace(/^Program log: /, '').slice(0, 220);
  return typeof sim.err === 'string' ? sim.err : JSON.stringify(sim.err).slice(0, 220);
}

export function checkSimulation(i: SimulationInput): CheckResult {
  const base = {
    id: 'simulation',
    title: 'Transaction simulation',
    critical: i.policy.criticalChecks.includes('simulation'),
    threshold: `failure → ${i.policy.simulation.onFailure} (simulated with sigVerify:false; never signed or sent)`,
    sources: i.sources,
  };
  if (!i.wallet) {
    return { ...base, critical: false, status: 'pass', value: { skipped: true }, display: 'skipped (no wallet given)', detail: 'Pass a wallet public key to simulate the exact swap transaction against mainnet.' };
  }
  if (i.error || !i.sim) {
    return { ...base, status: 'unknown', value: { skipped: false, error: i.error ?? 'no result' }, display: 'unknown (source unavailable)', detail: `Could not simulate: ${i.error ?? 'no result'}.` };
  }
  const sim = i.sim;
  const logsTail = (sim.logs ?? []).slice(-8);
  const deltas = i.deltas ?? [];
  const deltaText = deltas
    .filter((d) => d.delta != null && d.delta !== 0)
    .map((d) => `${d.delta! > 0 ? '+' : ''}${fmtNum(d.delta!)} ${d.label}`)
    .join(', ');
  if (sim.err == null) {
    return {
      ...base,
      status: 'pass',
      value: { success: true, unitsConsumed: sim.unitsConsumed ?? null, deltas, logsTail },
      display: `succeeds · ${sim.unitsConsumed?.toLocaleString('en-US') ?? '?'} CU${deltaText ? ` · ${deltaText}` : ''}`,
      detail: `The exact swap transaction succeeds in simulation for ${i.wallet}${deltaText ? ` with balance changes ${deltaText}` : ''}.`,
    };
  }
  const reason = simFailureReason(sim);
  return {
    ...base,
    status: i.policy.simulation.onFailure,
    value: { success: false, err: sim.err, reason, unitsConsumed: sim.unitsConsumed ?? null, deltas, logsTail },
    display: `FAILS: ${reason.slice(0, 80)}`,
    detail: `The swap transaction fails in simulation for this wallet: ${reason}.`,
  };
}
