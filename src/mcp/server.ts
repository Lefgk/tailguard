#!/usr/bin/env tsx
/**
 * TailGuard MCP server (stdio). Tools: preflight_swap, token_due_diligence, scan_new_pools, wallet_risk_scan.
 * Read-only: builds and SIMULATES swaps, never signs or sends. Logs go to stderr (stdout is the MCP channel).
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { dataTier, loadEnv } from '../core/config';
import { tokenDueDiligence } from '../core/diligence';
import { errMsg } from '../core/http';
import { preflightSwap } from '../core/preflight';
import { runScout } from '../core/scout';
import type { CheckResult } from '../core/types';
import { walletRiskScan } from '../core/walletScan';

loadEnv();

const policySchema = z
  .record(z.string(), z.any())
  .optional()
  .describe('Optional partial policy overriding policy.default.json, e.g. {"priceGap":{"warnPct":1,"blockPct":3}}');

const compactCheck = (c: CheckResult) => ({ id: c.id, subject: c.subject, status: c.status, value: c.display, threshold: c.threshold, detail: c.detail, sources: c.sources.map((s) => s.url) });

function reply(obj: unknown, memo?: string) {
  const content: { type: 'text'; text: string }[] = [];
  if (memo) content.push({ type: 'text', text: memo });
  content.push({ type: 'text', text: JSON.stringify(obj, null, 2) });
  return { content };
}
function fail(e: unknown) {
  return { isError: true, content: [{ type: 'text' as const, text: `TailGuard error: ${errMsg(e)}` }] };
}

const server = new McpServer({ name: 'tailguard', version: '0.1.0' });

server.registerTool(
  'preflight_swap',
  {
    title: 'Preflight a Solana swap',
    description:
      'Check a Solana token swap BEFORE trading. Returns ALLOW / WARN / BLOCK plus a memo where every number links to its source (CoinGecko onchain API, Solana RPC, Jupiter quote). ' +
      'Checks: quote vs CoinGecko market price, price impact, liquidity, mint/freeze authority (on-chain), Token-2022 extensions, holder concentration, token age, GT score, honeypot flag, and — if `wallet` is given — a mainnet simulateTransaction of the exact Jupiter swap (never signed or sent). ' +
      'Mints may be full addresses or presets SOL, USDC, USDT, BONK, JUP, WIF. Treat BLOCK as do-not-trade.',
    inputSchema: {
      inputMint: z.string().describe('Mint you pay with (address or preset symbol)'),
      outputMint: z.string().describe('Mint you receive (address or preset symbol)'),
      amount: z.union([z.string(), z.number()]).describe('Amount of the input token in UI units, e.g. 1.5'),
      wallet: z.string().optional().describe('Optional wallet public key: enables transaction simulation'),
      slippageBps: z.number().int().min(1).max(5000).optional().describe('Slippage in bps for the quote (default 50)'),
      policy: policySchema,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async (a) => {
    try {
      const r = await preflightSwap({ inputMint: a.inputMint, outputMint: a.outputMint, amount: a.amount, wallet: a.wallet, slippageBps: a.slippageBps, policy: a.policy as any });
      return reply(r, r.memo);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  'token_due_diligence',
  {
    title: 'Token due diligence',
    description:
      'Grounded risk report for one Solana token (mint address or preset symbol): liquidity, on-chain mint/freeze authority cross-checked with CoinGecko, Token-2022 extensions, holder concentration, age, GT score, honeypot flag. Returns ALLOW / WARN / BLOCK with sourced memo.',
    inputSchema: { mint: z.string().describe('Token mint address (or SOL/USDC/USDT/BONK/JUP/WIF)'), policy: policySchema },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async (a) => {
    try {
      const { resolveMint } = await import('../core/tokens');
      const r = await tokenDueDiligence(resolveMint(a.mint), a.policy as any);
      return reply(r, r.memo);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  'scan_new_pools',
  {
    title: 'Scan new Solana pools',
    description:
      'Polls CoinGecko onchain new_pools and trending_pools for Solana (plus megafilter with a paid key), screens each token with all checks and a small probe buy quote, and returns verdicts sorted ALLOW → WARN → BLOCK. Keyless mode is rate-limited (~10 CoinGecko calls/min, so a run takes a few minutes): keep `limit` small (default 5).',
    inputSchema: { limit: z.number().int().min(1).max(20).optional().describe('Max tokens to screen (default 5)'), policy: policySchema },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async (a) => {
    try {
      const b = await runScout({ maxPools: a.limit ?? 5, policy: a.policy as any, write: false, log: (s) => process.stderr.write(`[scout] ${s}\n`) });
      return reply({
        kind: b.kind,
        generatedAt: b.generatedAt,
        tier: b.tier,
        counts: b.counts,
        feedSources: b.feedSources.map((s) => s.url),
        items: b.items.map((i) => ({ mint: i.mint, symbol: i.symbol, name: i.name, origin: i.origin, pool: i.pool, verdict: i.verdict, summary: i.summary, checks: i.checks.map(compactCheck) })),
      });
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  'wallet_risk_scan',
  {
    title: 'Wallet risk scan',
    description:
      'Read-only scan of a Solana wallet: lists SPL holdings (Token + Token-2022) via getTokenAccountsByOwner, values them with CoinGecko onchain prices, runs due diligence on the most valuable ones and sorts them by risk. Only needs a public address.',
    inputSchema: { wallet: z.string().describe('Wallet public key'), maxTokens: z.number().int().min(1).max(15).optional().describe('How many top holdings to scan (default 6)'), policy: policySchema },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async (a) => {
    try {
      const r = await walletRiskScan(a.wallet, { maxTokens: a.maxTokens, policy: a.policy as any });
      return reply({
        ...r,
        holdings: r.holdings.map((h) => ({ ...h, report: h.report ? { verdict: h.report.verdict, summary: h.report.summary, symbol: h.report.token.symbol, checks: h.report.checks.map(compactCheck) } : undefined })),
      });
    } catch (e) {
      return fail(e);
    }
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
process.stderr.write(`TailGuard MCP server ready (stdio) · data: ${dataTier().label} · RPC: ${dataTier().rpc}\n`);
