/**
 * Live smoke test: hits the real APIs (CoinGecko/GeckoTerminal, Jupiter, Solana RPC) through the core library.
 * Fails if any source is unreachable or a report is malformed. usage: pnpm smoke
 */
import { cg } from '../src/core/coingecko';
import { dataTier, loadEnv } from '../src/core/config';
import { tokenDueDiligence } from '../src/core/diligence';
import { errMsg } from '../src/core/http';
import { jup } from '../src/core/jupiter';
import { preflightSwap } from '../src/core/preflight';
import { sol, WSOL } from '../src/core/solana';
import { PRESETS } from '../src/core/tokens';

loadEnv();
console.log(`data tier: ${dataTier().label} · RPC: ${dataTier().rpc}`);
let fails = 0;
async function step(name: string, fn: () => Promise<string>) {
  const t0 = Date.now();
  try {
    console.log(`✓ ${name} (${Date.now() - t0 < 0 ? 0 : ((Date.now() - t0) / 1000).toFixed(1)}s): ${await fn()}`);
  } catch (e) {
    fails++;
    console.log(`✗ ${name}: ${errMsg(e)}`);
  }
}

await step('CoinGecko onchain token price', async () => {
  const r = await cg.tokenPrices([WSOL, PRESETS.BONK.mint]);
  if (!r.data[WSOL]) throw new Error('no SOL price');
  return `SOL $${r.data[WSOL]}, BONK $${r.data[PRESETS.BONK.mint]}`;
});
await step('CoinGecko onchain new_pools', async () => `${(await cg.newPools()).data.data.length} pools`);
await step('CoinGecko simple/price', async () => `solana $${(await cg.simplePrice(['solana'])).data.solana}`);
await step('Jupiter quote', async () => `1 SOL → ${(await jup.quote(WSOL, PRESETS.USDC.mint, '1000000000')).data.outAmount} USDC (raw)`);
await step('Solana RPC getAccountInfo(mint)', async () => {
  const m = (await sol.getMint(PRESETS.BONK.mint)).data;
  if (!m) throw new Error('BONK mint not parsed');
  return `BONK ${m.program}, decimals ${m.decimals}, mintAuthority ${m.mintAuthority ?? 'none'}`;
});
await step('preflight SOL→BONK', async () => {
  const r = await preflightSwap({ inputMint: 'SOL', outputMint: 'BONK', amount: '1' });
  if (!r.checks.length || !r.memo.includes('](http')) throw new Error('malformed report');
  return `${r.verdict} — ${r.summary}`;
});
await step('due diligence JUP', async () => {
  const r = await tokenDueDiligence(PRESETS.JUP.mint);
  return `${r.verdict} — ${r.summary}`;
});
console.log(fails ? `${fails} step(s) failed` : 'all live sources OK');
process.exit(fails ? 1 : 0);
