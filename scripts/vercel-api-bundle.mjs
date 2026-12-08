// Bundles the Hono API into a single ESM Vercel function (api/index.js) for Vercel's git builds.
// Node's ESM loader on Vercel does not resolve extensionless relative imports, so the source is bundled.
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';

mkdirSync('api', { recursive: true });
await build({
  entryPoints: ['src/api/vercel.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  outfile: 'api/index.js',
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  logLevel: 'info',
});
