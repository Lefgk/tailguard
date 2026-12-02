import { readFileSync } from 'node:fs';
import defaultPolicyJson from '../../policy.default.json';

type Level = 'pass' | 'warn' | 'block';

export interface Policy {
  priceGap: { warnPct: number; blockPct: number };
  priceImpact: { warnPct: number; blockPct: number };
  liquidity: { minTotalUsdWarn: number; minTotalUsdBlock: number; tradePctOfDeepestPoolWarn: number; tradePctOfDeepestPoolBlock: number };
  authorities: { mintAuthority: Level; freezeAuthority: Level; cgMismatch: Level };
  token2022: {
    permanentDelegate: Level;
    transferHook: Level;
    nonTransferable: Level;
    defaultAccountStateFrozen: Level;
    pausable: Level;
    mintCloseAuthority: Level;
    confidentialTransfer: Level;
    transferFeeWarnBps: number;
    transferFeeBlockBps: number;
  };
  holders: { top10WarnPct: number; top10BlockPct: number };
  age: { warnBelowHours: number; blockBelowHours: number };
  gtScore: { warnBelow: number; blockBelow: number };
  honeypot: { onTrue: Level };
  simulation: { onFailure: Level };
  criticalChecks: string[];
  trustedMints: Record<string, string>;
  scout: { intervalMinutes: number; maxPools: number; minReserveUsd: number; probeSol: number };
}

export type PolicyInput = DeepPartial<Policy>;
type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? (T[K] extends any[] ? T[K] : DeepPartial<T[K]>) : T[K] };

function strip<T>(o: T): T {
  return JSON.parse(JSON.stringify(o, (k, v) => (k === '$comment' ? undefined : v)));
}

export const DEFAULT_POLICY: Policy = strip(defaultPolicyJson as unknown as Policy);

function merge(base: any, over: any): any {
  if (over === undefined || over === null) return base;
  if (typeof base !== 'object' || base === null || Array.isArray(base) || typeof over !== 'object' || Array.isArray(over)) return over;
  const out: any = { ...base };
  for (const [k, v] of Object.entries(over)) {
    if (k === '$comment') continue;
    out[k] = merge(base[k], v);
  }
  return out;
}

/** Merge a (partial) user policy over the defaults. */
export function resolvePolicy(input?: PolicyInput | string | null): Policy {
  if (!input) return DEFAULT_POLICY;
  const obj = typeof input === 'string' ? JSON.parse(readFileSync(input, 'utf8')) : input;
  return merge(DEFAULT_POLICY, strip(obj));
}

export const isTrusted = (p: Policy, mint: string): string | undefined => p.trustedMints[mint];
