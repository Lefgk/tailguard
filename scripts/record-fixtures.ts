/**
 * Records REAL live responses (keyless GeckoTerminal, Jupiter lite-api, Solana mainnet RPC) into test/fixtures/.
 * Unit tests replay these — no hand-written numbers. Re-run any time: `pnpm record-fixtures [simWallet] [frozenWallet]`.
 * Run WITHOUT COINGECKO_API_KEY so fixtures come from the keyless tier.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { cg, includedToken, mintFromId } from '../src/core/coingecko';
import { errMsg } from '../src/core/http';
import { jup } from '../src/core/jupiter';
import { sol, WSOL } from '../src/core/solana';
import type { Source } from '../src/core/types';

delete process.env.COINGECKO_API_KEY;
const DIR = 'test/fixtures';
mkdirSync(DIR, { recursive: true });
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const PYUSD = '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo';
const [simWallet, frozenWallet] = process.argv.slice(2);

function save(name: string, r: { data: unknown; source: Source }, extra: Record<string, unknown> = {}) {
  writeFileSync(`${DIR}/${name}.json`, JSON.stringify({ meta: { source: r.source, recordedAt: new Date().toISOString(), ...extra }, data: r.data }, null, 2) + '\n');
  console.log(`saved ${name}`);
}
async function rec(name: string, fn: () => Promise<{ data: unknown; source: Source }>, extra?: Record<string, unknown>) {
  try {
    const r = await fn();
    save(name, r, extra);
    return r;
  } catch (e) {
    console.log(`skip ${name}: ${errMsg(e)}`);
    return null;
  }
}

// pick a fresh token from the live new_pools feed: the newest pool whose base token is not SOL/USDC
const np = await cg.newPools();
save('gt-new-pools', np);
const pool = np.data.data.find((p) => ![WSOL, USDC].includes(mintFromId(p.relationships.base_token.data.id)) && Number(p.attributes.reserve_in_usd ?? 0) > 500)!;
const FRESH = mintFromId(pool.relationships.base_token.data.id);
console.log(`fresh token: ${includedToken(np.data, pool.relationships.base_token.data.id)?.attributes.symbol} ${FRESH}`);

await rec('gt-price-sol-bonk-fresh', () => cg.tokenPrices([WSOL, BONK, FRESH]));
await rec('gt-info-bonk', () => cg.tokenInfo(BONK));
await rec('gt-info-usdc', () => cg.tokenInfo(USDC));
await rec('gt-info-fresh', () => cg.tokenInfo(FRESH), { mint: FRESH });
await rec('gt-pools-bonk', () => cg.tokenPools(BONK));
await rec('gt-pools-fresh', () => cg.tokenPools(FRESH), { mint: FRESH });
await rec('rpc-mint-bonk', () => sol.getMintRaw(BONK));
await rec('rpc-mint-usdc', () => sol.getMintRaw(USDC));
await rec('rpc-mint-pyusd', () => sol.getMintRaw(PYUSD));
const mintFresh = await rec('rpc-mint-fresh', () => sol.getMintRaw(FRESH), { mint: FRESH });
const mintFreshProgram = (mintFresh?.data as any)?.value?.owner ?? 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
await rec('rpc-holders-fresh', () => sol.getHolderAccounts(FRESH, mintFreshProgram), { mint: FRESH });
await rec('rpc-largest-fresh', () => sol.getTokenLargestAccounts(FRESH), { mint: FRESH });
await rec('jup-quote-sol-bonk', () => jup.quote(WSOL, BONK, '1000000000', 50));
await rec('jup-quote-sol-fresh', () => jup.quote(WSOL, FRESH, '1000000000', 50), { mint: FRESH });

for (const [name, wallet, out] of [
  ['rpc-simulate-ok', simWallet, 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'],
  ['rpc-simulate-frozen', frozenWallet, USDC],
] as const) {
  if (!wallet) continue;
  try {
    const q = await jup.quote(WSOL, out, '1000000000', 100);
    const tx = await jup.swapTx(q.data, wallet);
    const sim = await sol.simulate(tx.data.swapTransaction, wallet, [wallet]);
    save(name, sim, { wallet, outputMint: out });
  } catch (e) {
    console.log(`skip ${name}: ${errMsg(e)}`);
  }
}
