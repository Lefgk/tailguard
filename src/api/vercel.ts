/** Vercel serverless entry: Node (req, res) handler wrapping the Hono app. Bundled by scripts/vercel-build.mjs. */
import { getRequestListener } from '@hono/node-server';
import { app } from './app';

export default getRequestListener(app.fetch);
