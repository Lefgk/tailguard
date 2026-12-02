/**
 * Takes 1440x900 screenshots of the running web console (pnpm dev) into docs/screenshots/.
 * usage: pnpm screenshots [--base http://127.0.0.1:5173] [--only preflight,token,wallet,scout]
 *        env: SHOT_WALLET (public address for the wallet scan), SHOT_TOKEN (risky mint), SHOT_SIM_WALLET (wallet for simulation)
 */
import { mkdirSync } from 'node:fs';
import { chromium, type Page } from 'playwright';

const args = process.argv.slice(2);
const flag = (k: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const BASE = flag('base') ?? 'http://127.0.0.1:5173';
const only = flag('only')?.split(',');
const OUT = 'docs/screenshots';
mkdirSync(OUT, { recursive: true });

const SOL = 'So11111111111111111111111111111111111111112';
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const SIM_WALLET = process.env.SHOT_SIM_WALLET ?? '';
const WALLET = process.env.SHOT_WALLET ?? '';
let TOKEN = process.env.SHOT_TOKEN ?? '';

async function settle(page: Page, selector: string, timeout = 240_000) {
  await page.waitForSelector(selector, { timeout });
  await page.waitForTimeout(600);
}

async function scrollTo(page: Page, selector: string, offset = 70) {
  await page.evaluate(
    ([sel, off]) => {
      const el = document.querySelector(sel as string);
      if (el) window.scrollTo({ top: (el as HTMLElement).getBoundingClientRect().top + window.scrollY - (off as number), behavior: 'instant' as ScrollBehavior });
    },
    [selector, offset],
  );
  await page.waitForTimeout(300);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'dark' });
const page = await ctx.newPage();
page.setDefaultTimeout(240_000);

const want = (k: string) => !only || only.includes(k);

if (want('preflight')) {
  const w = SIM_WALLET ? `&wallet=${SIM_WALLET}` : '';
  await page.goto(`${BASE}/#/preflight?in=${SOL}&out=${BONK}&amount=1${w}&run=1`);
  await settle(page, '.hero');
  await scrollTo(page, '.hero');
  await page.screenshot({ path: `${OUT}/1-swap-preflight.png` });
  console.log('saved 1-swap-preflight.png');
}

if (want('scout')) {
  await page.goto(`${BASE}/#/scout`);
  await settle(page, '.table');
  // expand the first BLOCK row to show its sourced checks
  if (!TOKEN) TOKEN = (await page.locator('tr.row-block .mono').first().textContent().catch(() => null)) ?? '';
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })); // hash nav keeps the previous page's scroll
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/4-scout-feed.png` });
  console.log('saved 4-scout-feed.png');
}

if (want('token')) {
  if (!TOKEN) throw new Error('set SHOT_TOKEN or have a scout brief with a BLOCK item');
  await page.goto(`${BASE}/#/token/${TOKEN}`);
  await settle(page, '.hero');
  await scrollTo(page, '.token-head', 80);
  await page.screenshot({ path: `${OUT}/2-token-due-diligence.png` });
  console.log(`saved 2-token-due-diligence.png (${TOKEN})`);
}

if (want('wallet')) {
  if (!WALLET) throw new Error('set SHOT_WALLET to a public address');
  await page.goto(`${BASE}/#/wallet/${WALLET}`);
  await settle(page, '.holdings', 400_000);
  // open the riskiest scanned holding
  await page.locator('.holding-row:not([disabled])').first().click().catch(() => {});
  await page.waitForTimeout(400);
  await scrollTo(page, '.hero');
  await page.screenshot({ path: `${OUT}/3-wallet-risk-scan.png` });
  console.log('saved 3-wallet-risk-scan.png');
}

await browser.close();
