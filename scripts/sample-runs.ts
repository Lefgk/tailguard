/**
 * Runs the preflight CLI live and writes the verbatim outputs to docs/sample-runs.md.
 * usage: pnpm tsx scripts/sample-runs.ts [simWallet]
 * Picks the fresh token from the live CoinGecko new_pools feed at run time.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { cg, includedToken, mintFromId } from '../src/core/coingecko';
import { dataTier, loadEnv } from '../src/core/config';
import { WSOL } from '../src/core/solana';

loadEnv();
const simWallet = process.argv[2];
const np = await cg.newPools();
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const pool = np.data.data.find((p) => ![WSOL, USDC].includes(mintFromId(p.relationships.base_token.data.id)) && Number(p.attributes.reserve_in_usd ?? 0) >= 5000) ?? np.data.data[0];
const fresh = mintFromId(pool.relationships.base_token.data.id);
const freshSym = includedToken(np.data, pool.relationships.base_token.data.id)?.attributes.symbol ?? fresh;

const runs: { title: string; args: string[] }[] = [
  { title: 'SOL → BONK, 1 SOL', args: ['SOL', 'BONK', '1'] },
  { title: 'SOL → USDC, 1 SOL', args: ['SOL', 'USDC', '1'] },
  { title: `SOL → ${freshSym} (fresh pool from the live new_pools feed: ${pool.attributes.name}, created ${pool.attributes.pool_created_at}), 1 SOL`, args: ['SOL', fresh, '1'] },
];
if (simWallet) runs.push({ title: `SOL → JUP, 1 SOL, with transaction simulation for public wallet ${simWallet}`, args: ['SOL', 'JUP', '1', simWallet] });

const out: string[] = [
  '# Sample runs (live, unedited)',
  '',
  `Recorded ${new Date().toISOString()} with \`pnpm preflight\` · data tier: ${dataTier().label} · Solana RPC: ${dataTier().rpc}.`,
  `The fresh token was taken from the live feed [${np.source.url}](${np.source.url}). Exit code 1 = BLOCK.`,
  '',
];
for (const r of runs) {
  console.log(`running: pnpm preflight ${r.args.join(' ')}`);
  let text: string;
  let code = 0;
  try {
    text = execFileSync('npx', ['tsx', 'src/cli/preflight.ts', ...r.args], { encoding: 'utf8', env: { ...process.env, FORCE_COLOR: '0' }, maxBuffer: 10_000_000 });
  } catch (e: any) {
    text = (e.stdout ?? '') + (e.stderr ?? '');
    code = e.status ?? 1;
  }
  const verdict = text.match(/^\s*(ALLOW|WARN|BLOCK)\s/m)?.[1] ?? '?';
  out.push(`## ${r.title} → **${verdict}**`, '', '```text', `$ pnpm preflight ${r.args.join(' ')}   # exit ${code}`, text.split('\n\n**')[0].trimEnd(), '```', '');
  const memo = text.slice(text.indexOf('\n**') + 1);
  if (memo.includes('**')) out.push('<details><summary>Memo (markdown, every value links to its source)</summary>', '', memo.trim(), '', '</details>', '');
}
writeFileSync('docs/sample-runs.md', out.join('\n'));
console.log('wrote docs/sample-runs.md');
