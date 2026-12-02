/**
 * Starts the TailGuard MCP server over stdio with the official MCP client SDK, lists tools and calls each one once.
 * usage: pnpm mcp:smoke [walletForScan]
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const WALLET = process.argv[2] ?? '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';
const transport = new StdioClientTransport({ command: 'npx', args: ['tsx', 'src/mcp/server.ts'], env: { ...process.env } as Record<string, string>, stderr: 'inherit' });
const client = new Client({ name: 'tailguard-mcp-smoke', version: '0.1.0' });
await client.connect(transport);

const { tools } = await client.listTools();
console.log(`tools: ${tools.map((t) => t.name).join(', ')}`);

const calls: [string, Record<string, unknown>][] = [
  ['preflight_swap', { inputMint: 'SOL', outputMint: 'BONK', amount: 0.5 }],
  ['token_due_diligence', { mint: 'JUP' }],
  ['scan_new_pools', { limit: 2 }],
  ['wallet_risk_scan', { wallet: WALLET, maxTokens: 3 }],
];
let failed = 0;
for (const [name, args] of calls) {
  const t0 = Date.now();
  // keyless CoinGecko is 10 calls/min, so scans can take a few minutes
  const res: any = await client.callTool({ name, arguments: args }, undefined, { timeout: 600_000 });
  const text = res.content?.[res.content.length - 1]?.text ?? '';
  if (res.isError) {
    failed++;
    console.log(`✗ ${name}(${JSON.stringify(args)}) → ${text}`);
    continue;
  }
  const j = JSON.parse(text);
  const headline =
    j.kind === 'preflight_swap' || j.kind === 'token_due_diligence'
      ? `${j.verdict} — ${j.summary} (${j.checks.length} checks)`
      : j.kind === 'scout_brief'
        ? `${j.counts.screened} screened: ${j.items.map((i: any) => `${i.symbol}=${i.verdict}`).join(', ')}`
        : `${j.summary} worst=${j.worstVerdict}`;
  console.log(`✓ ${name}(${JSON.stringify(args)}) in ${((Date.now() - t0) / 1000).toFixed(1)}s → ${headline}`);
}
await client.close();
process.exit(failed ? 1 : 0);
