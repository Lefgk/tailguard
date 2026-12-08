#!/usr/bin/env tsx
/**
 * pnpm scout [--once] [--interval 10] [--limit 8] [--policy file.json]
 * Polls CoinGecko onchain new/trending Solana pools, screens each token, writes briefs/<timestamp>.md (+ .json),
 * and optionally posts to Telegram when TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are set. Ctrl-C stops it.
 */
import { relative } from 'node:path';
import { parseFlags, gray, bold } from '../cli/format';
import { dataTier, loadEnv } from '../core/config';
import { errMsg } from '../core/http';
import { resolvePolicy } from '../core/policy';
import { postTelegram, runScout } from '../core/scout';

loadEnv();
const { flags } = parseFlags(process.argv.slice(2));
const policyPath = typeof flags.policy === 'string' ? flags.policy : undefined;
const policy = resolvePolicy(policyPath);
const intervalMin = Number(flags.interval ?? policy.scout.intervalMinutes);
const limit = flags.limit ? Number(flags.limit) : undefined;
// a NaN/0 interval would make setInterval fire back-to-back and hammer the rate-limited APIs
if (!(intervalMin >= 1)) {
  console.error(`--interval must be a number of minutes ≥ 1 (got ${JSON.stringify(flags.interval)})`);
  process.exit(2);
}
if (limit !== undefined && !(Number.isInteger(limit) && limit >= 1)) {
  console.error(`--limit must be a whole number ≥ 1 (got ${JSON.stringify(flags.limit)})`);
  process.exit(2);
}
const log = (s: string) => console.log(gray(`[${new Date().toISOString().slice(11, 19)}] ${s}`));

async function tick() {
  log(`scout run · data: ${dataTier().label} · RPC: ${dataTier().rpc}`);
  try {
    const b = await runScout({ policy: policyPath, maxPools: limit, log });
    console.log(bold(`brief: ${b.counts.ALLOW} ALLOW · ${b.counts.WARN} WARN · ${b.counts.BLOCK} BLOCK (${b.counts.screened} screened)`));
    for (const i of b.items) console.log(`  ${i.verdict.padEnd(5)} ${i.symbol.padEnd(14)} ${i.mint}  ${i.summary}`);
    if (b.files) console.log(`wrote ${relative(process.cwd(), b.files.markdown)} and ${relative(process.cwd(), b.files.json)}`);
    const tg = await postTelegram(b);
    log(tg === 'disabled' ? 'telegram: off (set TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID to enable)' : `telegram: ${tg}`);
  } catch (e) {
    console.error(`scout run failed: ${errMsg(e)}`);
    if (flags.once) process.exitCode = 1;
  }
}

await tick();
if (!flags.once) {
  log(`next run in ${intervalMin} min (Ctrl-C to stop)`);
  const timer = setInterval(async () => {
    await tick();
    log(`next run in ${intervalMin} min (Ctrl-C to stop)`);
  }, intervalMin * 60_000);
  process.on('SIGINT', () => {
    clearInterval(timer);
    log('stopped');
    process.exit(0);
  });
}
