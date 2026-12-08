// Bundles the Hono API into a single ESM Vercel function (api/index.js) for Vercel's git builds.
// Node's ESM loader on Vercel does not resolve extensionless relative imports, so the source is bundled.
import { build } from 'esbuild';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';

// The function has no briefs/ directory at runtime: inline the newest committed brief so /api/scout/latest is not empty.
const briefs = existsSync('briefs') ? readdirSync('briefs').filter((f) => f.endsWith('.json')).sort() : [];
const brief = briefs.length ? JSON.stringify(JSON.parse(readFileSync(`briefs/${briefs.at(-1)}`, 'utf8'))) : null;

mkdirSync('api', { recursive: true });
await build({
  entryPoints: ['src/api/vercel.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  outfile: 'api/index.js',
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  define: brief ? { __TAILGUARD_BUNDLED_BRIEF__: JSON.stringify(brief) } : {},
  logLevel: 'info',
});
