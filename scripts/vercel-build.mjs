// Builds a Vercel Build Output API v3 bundle in .vercel/output:
//   static/            the Vite web console (dist/web)
//   functions/api.func the Hono API bundled into one ESM file (esbuild), plus the example scout brief.
// Deploy with: vercel deploy --prebuilt [--prod]. No secrets are bundled: server-side keys come from Vercel env vars at runtime.
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const OUT = '.vercel/output';
rmSync(OUT, { recursive: true, force: true });
execSync('pnpm exec vite build', { stdio: 'inherit' });

mkdirSync(`${OUT}/static`, { recursive: true });
cpSync('dist/web', `${OUT}/static`, { recursive: true });

const FN = `${OUT}/functions/api.func`;
mkdirSync(FN, { recursive: true });
await build({
  entryPoints: ['src/api/vercel.ts'],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  outfile: `${FN}/index.mjs`,
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  logLevel: 'info',
});
if (existsSync('briefs')) cpSync('briefs', `${FN}/briefs`, { recursive: true });
writeFileSync(`${FN}/package.json`, JSON.stringify({ type: 'module' }));
writeFileSync(
  `${FN}/.vc-config.json`,
  JSON.stringify({ runtime: 'nodejs22.x', handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: false, maxDuration: 300 }, null, 2),
);
writeFileSync(
  `${OUT}/config.json`,
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: '^/api(?:/.*)?$', dest: '/api' },
        { handle: 'filesystem' },
        { src: '^/(.*)$', dest: '/index.html' },
      ],
    },
    null,
    2,
  ),
);
console.log('Vercel build output ready in .vercel/output');
