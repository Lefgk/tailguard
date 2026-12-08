import { describe, expect, it } from 'vitest';
import { app } from '../src/api/app';
import { clampInt, toRaw } from '../src/core/checks/util';
import { parseSlippageBps } from '../src/core/preflight';
import { newestBrief, type ScoutBrief } from '../src/core/scout';
import { resolveMint } from '../src/core/tokens';
import { InputError } from '../src/core/types';
import { BONK, SOL } from './helpers';

// All requests below fail validation before any network call, so these tests are offline.
const post = (path: string, body: string) => app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body });

describe('input validation', () => {
  it('slippageBps: default, numeric strings, and rejects junk instead of silently using 50', () => {
    expect(parseSlippageBps(undefined)).toBe(50);
    expect(parseSlippageBps('')).toBe(50);
    expect(parseSlippageBps('100')).toBe(100);
    expect(parseSlippageBps(300)).toBe(300);
    for (const bad of ['abc', 0, -5, 1.5, 5001, NaN, {}]) expect(() => parseSlippageBps(bad)).toThrow(InputError);
  });

  it('clampInt: NaN/missing fall back to the default, out-of-range values are clamped', () => {
    expect(clampInt('abc', 1, 15, 6)).toBe(6);
    expect(clampInt(undefined, 1, 15, 6)).toBe(6);
    expect(clampInt('', 1, 15, 6)).toBe(6);
    expect(clampInt('99', 1, 15, 6)).toBe(15);
    expect(clampInt(-3, 1, 12, 6)).toBe(1);
    expect(clampInt('4.9', 1, 12, 6)).toBe(4);
  });

  it('resolveMint and toRaw raise InputError with a readable message', () => {
    expect(() => resolveMint(undefined)).toThrow(/mint is required/);
    expect(() => resolveMint('bonkk')).toThrow(InputError);
    expect(resolveMint(' bonk ')).toBe(BONK);
    expect(() => toRaw('1e5', 9)).toThrow(/invalid amount/);
    expect(() => toRaw('0.0000000001', 9)).toThrow(/smallest unit is 0.000000001/);
    expect(toRaw('1.5', 9)).toBe('1500000000');
  });

  it('newestBrief picks the latest generatedAt and ignores nulls', () => {
    const b = (t: string) => ({ generatedAt: t }) as ScoutBrief;
    expect(newestBrief(null, b('2026-12-01T00:00:00Z'), b('2026-12-02T00:00:00Z'), undefined)?.generatedAt).toBe('2026-12-02T00:00:00Z');
    expect(newestBrief(null, undefined)).toBeNull();
  });
});

describe('HTTP API errors', () => {
  it('bad caller input is a 400 with a JSON error', async () => {
    const cases: [Response | Promise<Response>, RegExp][] = [
      [post('/api/preflight', 'not json'), /must be JSON/],
      [post('/api/preflight', JSON.stringify({ outputMint: 'BONK', amount: '1' })), /mint is required/],
      [post('/api/preflight', JSON.stringify({ inputMint: 'SOL', outputMint: 'SOL', amount: '1' })), /same/],
      [post('/api/preflight', JSON.stringify({ inputMint: 'SOL', outputMint: 'BONK', amount: 'abc' })), /invalid amount/],
      [post('/api/preflight', JSON.stringify({ inputMint: 'SOL', outputMint: 'BONK', amount: '1', slippageBps: 'abc' })), /slippageBps/],
      [post('/api/preflight', JSON.stringify({ inputMint: SOL, outputMint: BONK, amount: '1', wallet: 'nope' })), /not a valid Solana public key/],
      [app.request('/api/wallet/not-a-wallet?max=abc'), /not a valid Solana public key/],
      [app.request('/api/token/notamint'), /not a mint address/],
    ];
    for (const [p, msg] of cases) {
      const res = await p;
      expect(res.status).toBe(400);
      expect((await res.json()).error).toMatch(msg);
    }
  });

  it('unknown /api routes return a JSON 404', async () => {
    const res = await app.request('/api/nope');
    expect(res.status).toBe(404);
    expect((await res.json()).error).toMatch(/no such endpoint/);
  });

  it('scout/latest serves the committed brief', async () => {
    const res = await app.request('/api/scout/latest');
    const b = await res.json();
    expect(res.status).toBe(200);
    expect(b.kind).toBe('scout_brief');
    expect(b.items.length).toBeGreaterThan(0);
  });
});
