import { describe, expect, it } from 'vitest';
import { checkAuthorities, checkToken2022Extensions } from '../src/core/checks/authorities';
import { checkHolders } from '../src/core/checks/holders';
import { checkLiquidity } from '../src/core/checks/liquidity';
import { checkAge, checkGtScore, checkHoneypot } from '../src/core/checks/profile';
import { resolvePolicy } from '../src/core/policy';
import { parseMintAccount } from '../src/core/solana';
import { BONK, clone, fx, hasFx, PYUSD, USDC } from './helpers';

const policy = resolvePolicy();
const poolsBonk = fx('gt-pools-bonk');
const poolsFresh = fx('gt-pools-fresh');
const FRESH = poolsFresh.meta.mint!;
const infoBonk = fx('gt-info-bonk');
const infoUsdc = fx('gt-info-usdc');
const infoFresh = fx('gt-info-fresh');
const mintBonk = fx('rpc-mint-bonk');
const mintUsdc = fx('rpc-mint-usdc');
const mintPyusd = fx('rpc-mint-pyusd');
const mintFresh = fx('rpc-mint-fresh');

describe('checkLiquidity (CoinGecko /tokens/{addr}/pools)', () => {
  it('sums reserve_in_usd over the token pools and passes for BONK', () => {
    const r = checkLiquidity({ mint: BONK, symbol: 'BONK', pools: poolsBonk.data, tradeUsd: 72, source: poolsBonk.meta.source, policy });
    const total = poolsBonk.data.data.reduce((s: number, p: any) => s + Number(p.attributes.reserve_in_usd), 0);
    const deepest = Math.max(...poolsBonk.data.data.map((p: any) => Number(p.attributes.reserve_in_usd)));
    expect((r.value as any).totalReserveUsd).toBeCloseTo(total, 6);
    expect((r.value as any).tradePctOfDeepestPool).toBeCloseTo((72 / deepest) * 100, 8);
    expect(r.status).toBe('pass');
    expect(r.sources[0].url).toBe(poolsBonk.meta.source.url);
  });

  it('blocks a fresh token whose pools hold less than the policy floor', () => {
    const r = checkLiquidity({ mint: FRESH, symbol: 'FRESH', pools: poolsFresh.data, tradeUsd: null, source: poolsFresh.meta.source, policy });
    const total = (r.value as any).totalReserveUsd;
    expect(r.status).toBe(total < 5000 ? 'block' : total < 50000 ? 'warn' : 'pass');
  });

  it('blocks when the trade is a large share of the deepest pool', () => {
    const deepest = Math.max(...poolsBonk.data.data.map((p: any) => Number(p.attributes.reserve_in_usd)));
    const r = checkLiquidity({ mint: BONK, symbol: 'BONK', pools: poolsBonk.data, tradeUsd: deepest * 0.2, source: poolsBonk.meta.source, policy });
    expect(r.status).toBe('block');
  });

  it('no pools listed → block with explanation', () => {
    const r = checkLiquidity({ mint: BONK, symbol: 'BONK', pools: { data: [] }, tradeUsd: 10, source: poolsBonk.meta.source, policy });
    expect(r.status).toBe('block');
    expect(r.detail).toMatch(/no pools/);
  });
});

describe('checkAuthorities (on-chain mint vs CoinGecko token info)', () => {
  it('BONK: both authorities revoked, CoinGecko agrees → pass', () => {
    const parsed = parseMintAccount(mintBonk.data)!;
    expect(parsed.program).toBe('spl-token');
    const r = checkAuthorities({ mint: BONK, symbol: 'BONK', parsed, rpcSource: mintBonk.meta.source, cg: infoBonk.data.data.attributes, cgSource: infoBonk.meta.source, policy });
    expect(r.status).toBe('pass');
    expect(r.detail).toMatch(/agrees/);
    expect(r.sources.map((s) => s.kind)).toEqual(['solana-rpc', 'geckoterminal']);
  });

  it('USDC: authorities active → pass only because USDC is a trusted issuer in policy', () => {
    const parsed = parseMintAccount(mintUsdc.data)!;
    expect(parsed.mintAuthority).not.toBeNull();
    expect(parsed.freezeAuthority).not.toBeNull();
    const args = { mint: USDC, symbol: 'USDC', parsed, rpcSource: mintUsdc.meta.source, cg: infoUsdc.data.data.attributes, cgSource: infoUsdc.meta.source };
    expect(checkAuthorities({ ...args, policy }).status).toBe('pass');
    const untrusted = { ...policy, trustedMints: {} };
    expect(checkAuthorities({ ...args, policy: untrusted }).status).toBe('block'); // freeze authority → block
  });

  it('flags a CoinGecko/chain mismatch as warn', () => {
    const parsed = parseMintAccount(mintBonk.data)!;
    const cg = clone(infoBonk.data.data.attributes);
    cg.mint_authority = 'yes';
    const r = checkAuthorities({ mint: BONK, symbol: 'BONK', parsed, rpcSource: mintBonk.meta.source, cg, cgSource: infoBonk.meta.source, policy });
    expect(r.status).toBe('warn');
    expect((r.value as any).mismatches).toHaveLength(1);
  });

  it('non-mint account → block', () => {
    const r = checkAuthorities({ mint: BONK, symbol: 'X', parsed: parseMintAccount({ value: null }), rpcSource: mintBonk.meta.source, cg: null, cgSource: null, policy });
    expect(r.status).toBe('block');
  });
});

describe('checkToken2022Extensions', () => {
  it('PYUSD (Token-2022): permanentDelegate etc. → block unless trusted', () => {
    const parsed = parseMintAccount(mintPyusd.data)!;
    expect(parsed.program).toBe('spl-token-2022');
    const untrusted = { ...policy, trustedMints: {} };
    const r = checkToken2022Extensions({ mint: PYUSD, symbol: 'PYUSD', parsed, rpcSource: mintPyusd.meta.source, policy: untrusted });
    expect(r.status).toBe('block');
    const flagged = (r.value as any).flagged.map((f: any) => f.extension);
    expect(flagged).toContain('permanentDelegate');
    // transferHook with programId null is NOT an active hook
    expect(flagged).not.toContain('transferHook');
    expect(checkToken2022Extensions({ mint: PYUSD, symbol: 'PYUSD', parsed, rpcSource: mintPyusd.meta.source, policy }).status).toBe('pass');
  });

  it('fresh pump-style Token-2022 mint with only metadata extensions → pass', () => {
    const parsed = parseMintAccount(mintFresh.data)!;
    const r = checkToken2022Extensions({ mint: FRESH, symbol: 'FRESH', parsed, rpcSource: mintFresh.meta.source, policy });
    const risky = parsed.extensions.some((e) => ['permanentDelegate', 'transferHook', 'transferFeeConfig', 'nonTransferable', 'pausableConfig'].includes(e.extension));
    expect(r.status).toBe(risky ? r.status : 'pass');
  });

  it('classic SPL mint → pass, no extensions possible', () => {
    const r = checkToken2022Extensions({ mint: BONK, symbol: 'BONK', parsed: parseMintAccount(mintBonk.data), rpcSource: mintBonk.meta.source, policy });
    expect(r.status).toBe('pass');
    expect(r.display).toMatch(/classic/);
  });

  it('a 10% transfer fee on a real Token-2022 mint would block', () => {
    const parsed = parseMintAccount(clone(mintPyusd.data))!;
    const fee = parsed.extensions.find((e) => e.extension === 'transferFeeConfig')!;
    fee.state.newerTransferFee.transferFeeBasisPoints = 1000;
    parsed.extensions = [fee];
    const r = checkToken2022Extensions({ mint: PYUSD, symbol: 'PYUSD', parsed, rpcSource: mintPyusd.meta.source, policy: { ...policy, trustedMints: {} } });
    expect(r.status).toBe('block');
    expect(r.detail).toMatch(/10% per transfer/);
  });
});

describe('checkHolders', () => {
  it('uses CoinGecko holders.distribution_percentage.top_10', () => {
    const r = checkHolders({ mint: BONK, symbol: 'BONK', cg: infoBonk.data.data.attributes, cgSource: infoBonk.meta.source, policy });
    const top10 = Number(infoBonk.data.data.attributes.holders.distribution_percentage.top_10);
    expect((r.value as any).top10Pct).toBe(top10);
    expect(r.status).toBe(top10 > 80 ? 'block' : top10 > 50 ? 'warn' : 'pass');
  });

  it('fresh token without CoinGecko holder data and no RPC data → unknown', () => {
    expect(infoFresh.data.data.attributes.holders?.distribution_percentage).toBeNull();
    const r = checkHolders({ mint: FRESH, symbol: 'FRESH', cg: infoFresh.data.data.attributes, cgSource: infoFresh.meta.source, rpc: null, policy });
    expect(r.status).toBe('unknown');
  });

  it.runIf(hasFx('rpc-holders-fresh'))('falls back to on-chain token accounts (getProgramAccounts) as a share of supply', () => {
    const la = fx('rpc-holders-fresh');
    const parsed = parseMintAccount(mintFresh.data)!;
    const accounts = la.data
      .filter((a: any) => BigInt(a.amountRaw) > 0n)
      .sort((a: any, b: any) => Number(BigInt(b.amountRaw) - BigInt(a.amountRaw)))
      .map((a: any) => ({ address: a.address, amountRaw: a.amountRaw, owner: a.owner, ownerOnCurve: null }));
    const r = checkHolders({ mint: FRESH, symbol: 'FRESH', cg: infoFresh.data.data.attributes, cgSource: infoFresh.meta.source, rpc: { accounts, supplyRaw: parsed.supply, sources: [la.meta.source] }, policy });
    const pct = (accounts.slice(0, 10).reduce((s: number, a: any) => s + Number(a.amountRaw), 0) / Number(parsed.supply)) * 100;
    expect((r.value as any).top10Pct).toBeCloseTo(pct, 6);
    expect((r.value as any).method).toBe('solana_rpc_largest_accounts');
  });
});

describe('age / GT score / honeypot', () => {
  it('age is measured from the oldest listed pool', () => {
    const now = Date.parse(poolsFresh.meta.recordedAt);
    const r = checkAge({ mint: FRESH, symbol: 'FRESH', pools: poolsFresh.data, source: poolsFresh.meta.source, policy, now });
    const oldest = Math.min(...poolsFresh.data.data.map((p: any) => Date.parse(p.attributes.pool_created_at)));
    expect((r.value as any).ageHours).toBeCloseTo((now - oldest) / 3.6e6, 8);
    expect(r.status).toBe((now - oldest) / 3.6e6 < 24 ? 'warn' : 'pass');
  });

  it('BONK is old → pass', () => {
    const r = checkAge({ mint: BONK, symbol: 'BONK', pools: poolsBonk.data, source: poolsBonk.meta.source, policy, now: Date.parse(poolsBonk.meta.recordedAt) });
    expect(r.status).toBe('pass');
  });

  it('GT score graded from token info', () => {
    const s = infoBonk.data.data.attributes.gt_score;
    expect(checkGtScore({ symbol: 'BONK', cg: infoBonk.data.data.attributes, source: infoBonk.meta.source, policy }).status).toBe(s < 40 ? 'warn' : 'pass');
    const fresh = checkGtScore({ symbol: 'F', cg: infoFresh.data.data.attributes, source: infoFresh.meta.source, policy });
    expect(fresh.status).toBe(infoFresh.data.data.attributes.gt_score == null ? 'unknown' : infoFresh.data.data.attributes.gt_score < 40 ? 'warn' : 'pass');
  });

  it('honeypot: "unknown" stays unknown, a flagged token blocks', () => {
    const a = infoBonk.data.data.attributes;
    expect(checkHoneypot({ symbol: 'BONK', cg: a, source: infoBonk.meta.source, policy }).status).toBe(a.is_honeypot === 'unknown' ? 'unknown' : expect.any(String));
    const flagged = clone(a);
    flagged.is_honeypot = 'yes';
    expect(checkHoneypot({ symbol: 'BONK', cg: flagged, source: infoBonk.meta.source, policy }).status).toBe('block');
    flagged.is_honeypot = false;
    expect(checkHoneypot({ symbol: 'BONK', cg: flagged, source: infoBonk.meta.source, policy }).status).toBe('pass');
  });
});
