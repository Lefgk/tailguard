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
  /** Extra context appended to the detail (e.g. a slippage re-quote happened). */
  note?: string;
}

/** Jupiter v6 aggregator error codes (from its public IDL) that show up as "custom program error: 0x…". */
const JUP_ERRORS: Record<string, string> = {
  '0x1771': 'SlippageToleranceExceeded — the route output fell below your slippage limit',
  '0x1770': 'EmptyRoute',
  '0x1772': 'InvalidCalculation',
  '0x1773': 'MissingPlatformFeeAccount',
  '0x1778': 'NotEnoughAccountKeys',
};

/** True when the simulation failed only because the price moved past the slippage limit (worth one fresh re-quote). */
export function isSlippageFailure(sim: SimulationValue): boolean {
  return (sim.logs ?? []).some((l) => /JUP6Lkb.*custom program error: 0x1771/.test(l));
}

/** Extracts a short human reason from simulation logs / err. */
export function simFailureReason(sim: SimulationValue): string {
  const logs = sim.logs ?? [];
  const jup = logs.map((l) => /JUP6Lkb\S* failed: custom program error: (0x[0-9a-f]+)/i.exec(l)?.[1]).find(Boolean);
  if (jup && JUP_ERRORS[jup]) return `Jupiter error ${jup}: ${JUP_ERRORS[jup]}`;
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
      detail: `The exact swap transaction succeeds in simulation for ${i.wallet}${deltaText ? ` with balance changes ${deltaText}` : ''}.${i.note ? ` ${i.note}` : ''}`,
    };
  }
  const reason = simFailureReason(sim);
  return {
    ...base,
    status: i.policy.simulation.onFailure,
    value: { success: false, err: sim.err, reason, unitsConsumed: sim.unitsConsumed ?? null, deltas, logsTail },
    display: `FAILS: ${reason.slice(0, 80)}`,
    detail: `The swap transaction fails in simulation for this wallet: ${reason}.${i.note ? ` ${i.note}` : ''}`,
  };
}
