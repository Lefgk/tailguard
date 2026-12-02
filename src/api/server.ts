/** Local API for the web console. Binds to 127.0.0.1 only. Read-only; never signs or sends. */
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { existsSync } from 'node:fs';
import { dataTier } from '../core/config';
import { app } from './app';

const PORT = Number(process.env.TAILGUARD_API_PORT || 8787);

// Serve the built console (pnpm build) if present, so `pnpm start` works without Vite.
if (existsSync('dist/web/index.html')) {
  app.use('/*', serveStatic({ root: './dist/web' }));
  app.get('*', serveStatic({ path: './dist/web/index.html' }));
}

serve({ fetch: app.fetch, port: PORT, hostname: '127.0.0.1' }, (info) => {
  console.log(`TailGuard API on http://127.0.0.1:${info.port} · data: ${dataTier().label} · RPC: ${dataTier().rpc}`);
});
