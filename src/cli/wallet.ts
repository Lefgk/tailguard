#!/usr/bin/env tsx
/** pnpm wallet <publicKey> [--limit 6] [--json] — read-only wallet risk scan. */
import { fmtUsd } from '../core/checks/util';
import { dataTier, loadEnv } from '../core/config';
import { walletRiskScan } from '../core/walletScan';
import { bold, gray, parseFlags, verdictColor } from './format';

loadEnv();
const { positional, flags } = parseFlags(process.argv.slice(2));
if (!positional[0]) {
  console.error('usage: pnpm wallet <walletPublicKey> [--limit 6] [--json]');
  process.exit(2);
}
try {
  if (!flags.json) console.log(gray(`TailGuard wallet scan · data: ${dataTier().label} · RPC: ${dataTier().rpc}\n`));
  const r = await walletRiskScan(positional[0], { maxTokens: flags.limit ? Number(flags.limit) : undefined, onProgress: flags.json ? undefined : (m) => console.log(gray(`  … ${m}`)) });
  if (flags.json) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`\n${bold(r.summary)}  SOL balance: ${r.solBalance ?? 'unknown'}\n`);
    for (const h of r.holdings.slice(0, 25)) {
      const v = h.report ? verdictColor(h.report.verdict) : gray(' —   ');
      console.log(`${v} ${(h.report?.token.symbol ?? '').padEnd(10)} ${h.mint}  ${h.valueUsd != null ? fmtUsd(h.valueUsd) : 'no price'}  ${h.report?.summary ?? gray(h.note ?? '')}`);
    }
  }
} catch (e) {
  console.error(`error: ${(e as Error).message}`);
  process.exit(2);
}
