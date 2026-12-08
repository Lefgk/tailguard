/**
 * Vercel git-build entry for the Hono API. vercel.json rewrites /api and /api/* here.
 * (The prebuilt Build Output path in scripts/vercel-build.mjs uses src/api/vercel.ts instead.)
 */
export { default } from '../src/api/vercel.js';
