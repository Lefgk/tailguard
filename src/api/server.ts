/** Local API for the web console (Hono). Binds to 127.0.0.1 only. Read-only; never signs or sends. */
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { existsSync } from 'node:fs';
import { Hono } from 'hono';
import { dataTier, loadEnv } from '../core/config';
import { tokenDueDiligence } from '../core/diligence';
import { errMsg } from '../core/http';
import { DEFAULT_POLICY } from '../core/policy';
import { preflightSwap } from '../core/preflight';
import { latestBrief, runScout } from '../core/scout';
import { PRESETS, resolveMint, searchTokens } from '../core/tokens';
import { walletRiskScan } from '../core/walletScan';

loadEnv();
const app = new Hono();
const PORT = Number(process.env.TAILGUARD_API_PORT || 8787);

const bad = (e: unknown) => ({ error: errMsg(e) });

app.get('/api/health', (c) => c.json({ ok: true, tier: dataTier() }));
app.get('/api/presets', (c) => c.json(PRESETS));
app.get('/api/policy', (c) => c.json(DEFAULT_POLICY));

app.get('/api/search', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  if (q.length < 2) return c.json({ candidates: [] });
  try {
    return c.json(await searchTokens(q));
  } catch (e) {
    return c.json(bad(e), 502);
  }
});

app.post('/api/preflight', async (c) => {
  try {
    const b = await c.req.json();
    return c.json(await preflightSwap({ inputMint: b.inputMint, outputMint: b.outputMint, amount: b.amount, wallet: b.wallet || null, slippageBps: b.slippageBps, policy: b.policy }));
  } catch (e) {
    return c.json(bad(e), 400);
  }
});

app.get('/api/token/:mint', async (c) => {
  try {
    return c.json(await tokenDueDiligence(resolveMint(c.req.param('mint'))));
  } catch (e) {
    return c.json(bad(e), 400);
  }
});

app.get('/api/wallet/:address', async (c) => {
  try {
    const max = Number(c.req.query('max') ?? 6);
    return c.json(await walletRiskScan(c.req.param('address'), { maxTokens: Math.min(Math.max(max, 1), 15) }));
  } catch (e) {
    return c.json(bad(e), 400);
  }
});

app.get('/api/scout/latest', (c) => c.json(latestBrief() ?? { kind: 'scout_brief', items: [], empty: true }));

let scoutRunning: Promise<unknown> | null = null;
app.post('/api/scout/run', async (c) => {
  if (scoutRunning) return c.json({ error: 'a scout run is already in progress' }, 409);
  try {
    const b = await c.req.json().catch(() => ({}));
    scoutRunning = runScout({ maxPools: Math.min(Number(b.limit ?? 6), 12), log: (s) => console.log(`[scout] ${s}`) });
    return c.json(await scoutRunning);
  } catch (e) {
    return c.json(bad(e), 502);
  } finally {
    scoutRunning = null;
  }
});

// Serve the built console (pnpm build) if present, so `pnpm start` works without Vite.
if (existsSync('dist/web/index.html')) {
  app.use('/*', serveStatic({ root: './dist/web' }));
  app.get('*', serveStatic({ path: './dist/web/index.html' }));
}

serve({ fetch: app.fetch, port: PORT, hostname: '127.0.0.1' }, (info) => {
  console.log(`TailGuard API on http://127.0.0.1:${info.port} · data: ${dataTier().label} · RPC: ${dataTier().rpc}`);
});
