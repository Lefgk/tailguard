import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Source } from '../src/core/types';

export interface Fixture<T = any> {
  meta: { source: Source; recordedAt: string; mint?: string; wallet?: string; outputMint?: string };
  data: T;
}

/** Loads a fixture recorded from a REAL live response by scripts/record-fixtures.ts. */
export function fx<T = any>(name: string): Fixture<T> {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', `${name}.json`), 'utf8'));
}
export const hasFx = (name: string) => existsSync(join(__dirname, 'fixtures', `${name}.json`));

/** Deep clone so a test can perturb one field of a real response without touching the fixture. */
export const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

export const SOL = 'So11111111111111111111111111111111111111112';
export const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
export const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const PYUSD = '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo';
