#!/usr/bin/env tsx
/** pnpm diligence <mint|SYMBOL> [--policy file.json] [--json] */
import { dataTier, loadEnv } from '../core/config';
import { tokenDueDiligence } from '../core/diligence';
import { resolveMint } from '../core/tokens';
import { bold, gray, parseFlags, printChecks, verdictColor } from './format';

loadEnv();
const { positional, flags } = parseFlags(process.argv.slice(2));
if (!positional[0]) {
  console.error('usage: pnpm diligence <mint|SOL|USDC|BONK|JUP|WIF> [--policy file.json] [--json]');
  process.exit(2);
}
try {
  if (!flags.json) console.log(gray(`TailGuard due diligence · data: ${dataTier().label} · RPC: ${dataTier().rpc}\n`));
  const r = await tokenDueDiligence(resolveMint(positional[0]), typeof flags.policy === 'string' ? flags.policy : undefined);
  if (flags.json) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`${verdictColor(r.verdict)}  ${bold(`${r.token.symbol} (${r.token.name})`)} ${r.token.mint}\n  ${r.summary}\n`);
    printChecks(r.checks);
    console.log('\n' + r.memo);
  }
  process.exit(r.verdict === 'BLOCK' ? 1 : 0);
} catch (e) {
  console.error(`error: ${(e as Error).message}`);
  process.exit(2);
}
