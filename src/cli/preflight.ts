#!/usr/bin/env tsx
/** pnpm preflight <inputMint|SYMBOL> <outputMint|SYMBOL> <amount> [wallet] [--slippage 50] [--policy file.json] [--json] */
import { dataTier, loadEnv } from '../core/config';
import { preflightSwap } from '../core/preflight';
import { bold, gray, parseFlags, printChecks, verdictColor } from './format';

loadEnv();
const { positional, flags } = parseFlags(process.argv.slice(2));
const [input, output, amount, wallet] = positional;
if (!input || !output || !amount) {
  console.error('usage: pnpm preflight <inputMint|SOL|USDC|BONK|JUP|WIF> <outputMint|SYMBOL> <amount> [walletPubkey] [--slippage 50] [--policy file.json] [--json]');
  process.exit(2);
}

try {
  const t = dataTier();
  if (!flags.json) console.log(gray(`TailGuard preflight · data: ${t.label} · RPC: ${t.rpc}\n`));
  const r = await preflightSwap({
    inputMint: input,
    outputMint: output,
    amount,
    wallet: wallet ?? null,
    slippageBps: typeof flags.slippage === 'string' ? flags.slippage : undefined,
    policy: typeof flags.policy === 'string' ? flags.policy : undefined,
  });
  if (flags.json) {
    console.log(JSON.stringify(r, null, 2));
  } else {
    console.log(`${verdictColor(r.verdict)}  ${bold(r.summary)}\n`);
    printChecks(r.checks);
    console.log('\n' + r.memo);
  }
  process.exit(r.verdict === 'BLOCK' ? 1 : 0);
} catch (e) {
  console.error(`error: ${(e as Error).message}`);
  process.exit(2);
}
