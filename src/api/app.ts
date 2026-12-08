/** TailGuard HTTP API (Hono). Shared by the local server and the Vercel function. Read-only; never signs or sends. */
import { Hono, type Context } from 'hono';
import { dataTier, loadEnv } from '../core/config';
import { tokenDueDiligence } from '../core/diligence';
import { clampInt } from '../core/checks/util';
import { errMsg } from '../core/http';
import { DEFAULT_POLICY } from '../core/policy';
import { preflightSwap } from '../core/preflight';
import { bundledBrief, latestBrief, newestBrief, runScout, type ScoutBrief } from '../core/scout';
import { PRESETS, resolveMint, searchTokens } from '../core/tokens';
import { InputError } from '../core/types';
import { walletRiskScan } from '../core/walletScan';

loadEnv();
export const app = new Hono();
/** On Vercel the filesystem is read-only, so scout runs are returned but not written to briefs/. */
const READ_ONLY_FS = !!process.env.VERCEL;

/** Caller mistakes → 400; upstream (CoinGecko / Jupiter / RPC) failures → 502. */
const fail = (c: Context, e: unknown) => c.json({ error: errMsg(e) }, e instanceof InputError ? 400 : 502);

/** Parse a JSON body; a missing or malformed body is a 400, not a 502. */
async function body(c: Context): Promise<Record<string, any>> {
  const b = await c.req.json().catch(() => {
    throw new InputError('request body must be JSON');
  });
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw new InputError('request body must be a JSON object');
  return b;
}

app.onError((e, c) => fail(c, e));
app.notFound((c) => (c.req.path.startsWith('/api') ? c.json({ error: `no such endpoint: ${c.req.method} ${c.req.path}` }, 404) : c.text('Not found', 404)));

app.get('/api/health', (c) => c.json({ ok: true, tier: dataTier() }));
app.get('/api/presets', (c) => c.json(PRESETS));
app.get('/api/policy', (c) => c.json(DEFAULT_POLICY));

app.get('/api/search', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  if (q.length < 2) return c.json({ candidates: [] });
  try {
    return c.json(await searchTokens(q.slice(0, 64)));
  } catch (e) {
    return fail(c, e);
  }
});

app.post('/api/preflight', async (c) => {
  try {
    const b = await body(c);
    // policy only as an inline object: a string would be read as a file path on the server
    return c.json(await preflightSwap({ inputMint: b.inputMint, outputMint: b.outputMint, amount: b.amount, wallet: b.wallet || null, slippageBps: b.slippageBps, policy: b.policy && typeof b.policy === 'object' && !Array.isArray(b.policy) ? b.policy : undefined }));
  } catch (e) {
    return fail(c, e);
  }
});

app.get('/api/token/:mint', async (c) => {
  try {
    return c.json(await tokenDueDiligence(resolveMint(c.req.param('mint'))));
  } catch (e) {
    return fail(c, e);
  }
});

app.get('/api/wallet/:address', async (c) => {
  try {
    return c.json(await walletRiskScan(c.req.param('address'), { maxTokens: clampInt(c.req.query('max'), 1, 15, 6) }));
  } catch (e) {
    return fail(c, e);
  }
});

/** Last brief produced by this instance. On Vercel nothing is written to disk, so this is how a run shows up in /latest. */
let lastRun: ScoutBrief | null = null;

app.get('/api/scout/latest', (c) => c.json(newestBrief(lastRun, latestBrief(), bundledBrief()) ?? { kind: 'scout_brief', items: [], empty: true }));

let scoutRunning: Promise<ScoutBrief> | null = null;
app.post('/api/scout/run', async (c) => {
  if (scoutRunning) return c.json({ error: 'a scout run is already in progress — try again in a minute' }, 409);
  try {
    const b = await c.req.json().catch(() => ({}));
    scoutRunning = runScout({ write: !READ_ONLY_FS, maxPools: clampInt(b?.limit, 1, 12, 6), log: (s) => console.log(`[scout] ${s}`) });
    const brief = await scoutRunning;
    lastRun = { ...brief, files: undefined }; // local file paths are not useful to API clients
    return c.json(lastRun);
  } catch (e) {
    return fail(c, e);
  } finally {
    scoutRunning = null;
  }
});
