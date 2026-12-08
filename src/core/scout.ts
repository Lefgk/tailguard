/** Autonomous scout: polls CoinGecko onchain new/trending Solana pools, screens each token, writes a dated brief. */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { cg, includedToken, mintFromId, type CgPool, type CgPoolList } from './coingecko';
import { dataTier, getConfig } from './config';
import { checkPriceGap } from './checks/priceGap';
import { checkPriceImpact } from './checks/priceImpact';
import { clampInt, fmtHours, fmtUsd, toRaw, unknownResult } from './checks/util';
import { fetchTokenData, isFetched, tokenChecks } from './diligence';
import { errMsg, fetchJson } from './http';
import { jup } from './jupiter';
import { buildMemo, oneLine } from './memo';
import { resolvePolicy, type PolicyInput } from './policy';
import { WSOL } from './solana';
import { SourceError, type CheckResult, type DataTier, type Source, type Verdict } from './types';
import { computeVerdict } from './verdict';

export interface ScoutItem {
  mint: string;
  symbol: string;
  name: string;
  origin: 'new_pools' | 'trending_pools' | 'megafilter';
  pool: { address: string; name: string; dex: string | null; createdAt: string | null; reserveUsd: number; url: string };
  verdict: Verdict;
  summary: string;
  reasons: ReturnType<typeof computeVerdict>['reasons'];
  checks: CheckResult[];
  memo: string;
}

export interface ScoutBrief {
  kind: 'scout_brief';
  generatedAt: string;
  tier: DataTier;
  probe: { inputMint: string; amountSol: number };
  counts: { candidates: number; screened: number; BLOCK: number; WARN: number; ALLOW: number };
  feedSources: Source[];
  items: ScoutItem[];
  files?: { markdown: string; json: string };
}

export const BRIEFS_DIR = resolve(process.cwd(), 'briefs');

interface Candidate {
  mint: string;
  pool: CgPool;
  list: CgPoolList;
  origin: ScoutItem['origin'];
}

/** The token of interest in a pool: the base token, unless the base is a trusted/base asset (then the quote token). */
function tokenOfInterest(p: CgPool, trusted: Record<string, string>): string {
  const base = mintFromId(p.relationships.base_token.data.id);
  const quote = mintFromId(p.relationships.quote_token.data.id);
  return trusted[base] && !trusted[quote] ? quote : base;
}

export async function runScout(opts: { policy?: PolicyInput | string | null; maxPools?: number; write?: boolean; dir?: string; log?: (s: string) => void } = {}): Promise<ScoutBrief> {
  const policy = resolvePolicy(opts.policy);
  const log = opts.log ?? (() => {});
  const maxPools = clampInt(opts.maxPools, 1, 20, policy.scout.maxPools);
  const feedSources: Source[] = [];
  const lists: { origin: ScoutItem['origin']; list: CgPoolList }[] = [];

  const feeds: [ScoutItem['origin'], () => Promise<{ data: CgPoolList; source: Source }>][] = [];
  if (cg.tier() === 'pro') {
    // paid: megafilter pre-screens fresh pools server-side (age ≤ 24h, liquidity floor, newest first)
    feeds.push(['megafilter', () => cg.megafilter({ sort: 'pool_created_at_desc', pool_created_hour_max: 24, reserve_in_usd_min: policy.scout.minReserveUsd })]);
  }
  feeds.push(['new_pools', () => cg.newPools()], ['trending_pools', () => cg.trendingPools('1h')]);
  for (const [origin, fn] of feeds) {
    try {
      const r = await fn();
      feedSources.push(r.source);
      lists.push({ origin, list: r.data });
      log(`feed ${origin}: ${r.data.data.length} pools`);
    } catch (e) {
      if (e instanceof SourceError) feedSources.push(e.source);
      log(`feed ${origin} unavailable: ${errMsg(e)}`);
    }
  }
  if (!lists.length) throw new Error('all CoinGecko pool feeds are unavailable right now');

  const seen = new Set<string>();
  const candidates: Candidate[] = [];
  for (const { origin, list } of lists) {
    for (const p of list.data) {
      const mint = tokenOfInterest(p, policy.trustedMints);
      if (seen.has(mint) || policy.trustedMints[mint]) continue;
      if (Number(p.attributes.reserve_in_usd ?? 0) < policy.scout.minReserveUsd) continue;
      seen.add(mint);
      candidates.push({ mint, pool: p, list, origin });
    }
  }
  const picked = candidates.slice(0, maxPools);
  log(`${candidates.length} candidates ≥ ${fmtUsd(policy.scout.minReserveUsd)} liquidity; screening ${picked.length}`);

  // one batched price call for all tokens + SOL (probe trade valuation)
  let prices: Record<string, number | null> = {};
  let priceSources: Source[] = [];
  try {
    const r = await cg.tokenPrices([WSOL, ...picked.map((c) => c.mint)]);
    prices = r.data;
    priceSources = [r.source];
  } catch (e) {
    if (e instanceof SourceError) priceSources = [e.source];
  }
  const probeSol = policy.scout.probeSol;
  const probeUsd = prices[WSOL] != null ? prices[WSOL]! * probeSol : null;

  const items: ScoutItem[] = [];
  for (const [n, c] of picked.entries()) {
    const label = includedToken(c.list, `solana_${c.mint}`)?.attributes.symbol ?? c.mint;
    log(`[${n + 1}/${picked.length}] ${label} ${c.mint}`);
    const td = await fetchTokenData(c.mint);
    // The token's pool list can lag the new_pools feed by a few minutes: include the feed pool itself.
    if (isFetched(td.pools) && !td.pools.data.data.some((p) => p.attributes.address === c.pool.attributes.address)) {
      td.pools = { data: { ...td.pools.data, data: [...td.pools.data.data, c.pool] }, source: td.pools.source };
    }
    const checks: CheckResult[] = [];
    // probe: what would a small SOL buy look like right now?
    try {
      const q = await jup.quote(WSOL, c.mint, toRaw(String(probeSol), 9), 100);
      if (td.decimals != null)
        checks.push(
          checkPriceGap({ quote: q.data, inDecimals: 9, outDecimals: td.decimals, inSymbol: 'SOL', outSymbol: td.symbol, inPriceUsd: prices[WSOL] ?? null, outPriceUsd: prices[c.mint] ?? null, quoteSource: q.source, priceSources, policy }),
        );
      checks.push(checkPriceImpact(q.data, q.source, policy));
    } catch (e) {
      const noRoute = e instanceof SourceError && e.status === 400;
      if (noRoute)
        checks.push({
          id: 'price_gap',
          title: 'Quote vs market price',
          subject: `SOL→${td.symbol}`,
          critical: true,
          status: 'block',
          value: { noRoute: true, error: errMsg(e) },
          display: 'no route',
          detail: `Jupiter found no route for a ${probeSol} SOL buy (${errMsg(e)}).`,
          threshold: `warn > ${policy.priceGap.warnPct}%, block > ${policy.priceGap.blockPct}%`,
          sources: [e.source],
        });
      else checks.push(unknownResult({ id: 'price_gap', title: 'Quote vs market price', subject: `SOL→${td.symbol}`, critical: true, threshold: `warn > ${policy.priceGap.warnPct}%` }, e));
    }
    checks.push(...tokenChecks(td, policy, probeUsd));
    const v = computeVerdict(checks);
    const a = c.pool.attributes;
    const tier = dataTier();
    items.push({
      mint: c.mint,
      symbol: td.symbol,
      name: td.name,
      origin: c.origin,
      pool: {
        address: a.address,
        name: a.name,
        dex: c.pool.relationships.dex?.data?.id ?? null,
        createdAt: a.pool_created_at,
        reserveUsd: Number(a.reserve_in_usd ?? 0),
        url: `https://www.geckoterminal.com/solana/pools/${a.address}`,
      },
      verdict: v.verdict,
      summary: oneLine(v.verdict, v.reasons),
      reasons: v.reasons,
      checks,
      memo: buildMemo({ headline: `${td.symbol} (${c.mint}) — probe buy of ${probeSol} SOL`, verdict: v, checks, tier, generatedAt: new Date().toISOString() }),
    });
  }

  const RANK: Record<Verdict, number> = { BLOCK: 0, WARN: 1, ALLOW: 2 };
  items.sort((x, y) => RANK[y.verdict] - RANK[x.verdict]); // ALLOW (interesting) first, then WARN, then BLOCK
  const brief: ScoutBrief = {
    kind: 'scout_brief',
    generatedAt: new Date().toISOString(),
    tier: dataTier(),
    probe: { inputMint: WSOL, amountSol: probeSol },
    counts: {
      candidates: candidates.length,
      screened: items.length,
      BLOCK: items.filter((i) => i.verdict === 'BLOCK').length,
      WARN: items.filter((i) => i.verdict === 'WARN').length,
      ALLOW: items.filter((i) => i.verdict === 'ALLOW').length,
    },
    feedSources,
    items,
  };
  if (opts.write !== false) brief.files = writeBrief(brief, opts.dir ?? BRIEFS_DIR);
  return brief;
}

const ICON: Record<Verdict, string> = { ALLOW: '✅ ALLOW', WARN: '⚠️ WARN', BLOCK: '⛔ BLOCK' };

export function briefMarkdown(b: ScoutBrief): string {
  const when = b.generatedAt.replace('T', ' ').slice(0, 16) + ' UTC';
  const L: string[] = [];
  L.push(`# TailGuard scout brief — ${when}`);
  L.push('');
  L.push(
    `Screened **${b.counts.screened}** fresh/trending Solana pools (of ${b.counts.candidates} candidates with ≥ liquidity floor): **${b.counts.ALLOW} ALLOW · ${b.counts.WARN} WARN · ${b.counts.BLOCK} BLOCK**. Each token was checked with a probe buy of ${b.probe.amountSol} SOL.`,
  );
  L.push('');
  L.push(`Feeds: ${b.feedSources.map((s) => `[${s.label}](${s.url})`).join(' · ')}`);
  L.push('');
  L.push('| Verdict | Token | Pool | Liquidity | Age | Main reasons |');
  L.push('|---|---|---|---|---|---|');
  for (const i of b.items) {
    const age = i.pool.createdAt ? fmtHours((Date.parse(b.generatedAt) - Date.parse(i.pool.createdAt)) / 3.6e6) : 'n/a';
    const reasons = i.reasons.length ? i.reasons.slice(0, 3).map((r) => `${r.title}${r.subject && r.subject !== i.symbol ? ` (${r.subject})` : ''}: ${r.status}`).join('; ') : 'all checks passed';
    L.push(`| ${ICON[i.verdict]} | **${esc(i.symbol)}** \`${i.mint}\` | [${esc(i.pool.name)}](${i.pool.url}) ${i.pool.dex ?? ''} | ${fmtUsd(i.pool.reserveUsd)} | ${age} | ${esc(reasons)} |`);
  }
  L.push('');
  for (const i of b.items) {
    L.push(`## ${ICON[i.verdict]} — ${esc(i.symbol)} (${esc(i.name)})`);
    L.push('');
    L.push(`Mint \`${i.mint}\` · [GeckoTerminal pool](${i.pool.url}) · [Solana Explorer](https://explorer.solana.com/address/${i.mint}) · found via \`${i.origin}\``);
    L.push('');
    L.push(i.memo);
    L.push('');
  }
  L.push('---');
  L.push(`Data provided by [CoinGecko](https://www.coingecko.com/en/api) (${b.tier.label}). On-chain reads via Solana RPC (${b.tier.rpc}); quotes via Jupiter. TailGuard never signs or sends transactions. Not financial advice.`);
  return L.join('\n');
}

const esc = (s: string) => s.replace(/\|/g, '\\|');

export function writeBrief(b: ScoutBrief, dir = BRIEFS_DIR): { markdown: string; json: string } {
  mkdirSync(dir, { recursive: true });
  const stamp = b.generatedAt.slice(0, 16).replace(':', '-') + 'Z';
  const md = join(dir, `${stamp}.md`);
  const js = join(dir, `${stamp}.json`);
  writeFileSync(md, briefMarkdown(b) + '\n');
  writeFileSync(js, JSON.stringify(b, null, 2) + '\n');
  return { markdown: md, json: js };
}

export function latestBrief(dir = BRIEFS_DIR): ScoutBrief | null {
  try {
    const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
    if (!files.length) return null;
    return JSON.parse(readFileSync(join(dir, files[files.length - 1]), 'utf8'));
  } catch {
    return null;
  }
}

/** Newest committed brief, inlined by scripts/vercel-api-bundle.mjs (the Vercel function has no briefs/ directory). */
declare const __TAILGUARD_BUNDLED_BRIEF__: string | undefined;
export function bundledBrief(): ScoutBrief | null {
  try {
    return typeof __TAILGUARD_BUNDLED_BRIEF__ === 'string' ? JSON.parse(__TAILGUARD_BUNDLED_BRIEF__) : null;
  } catch {
    return null;
  }
}

/** The most recent of the given briefs (by generatedAt); null if none. */
export function newestBrief(...briefs: (ScoutBrief | null | undefined)[]): ScoutBrief | null {
  let best: ScoutBrief | null = null;
  for (const b of briefs) if (b && (!best || Date.parse(b.generatedAt) > Date.parse(best.generatedAt))) best = b;
  return best;
}

/** Optional Telegram post. Off unless TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are both set. */
export async function postTelegram(b: ScoutBrief): Promise<'sent' | 'disabled' | string> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chat = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chat) return 'disabled';
  void getConfig();
  const lines = [`TailGuard scout — ${b.counts.ALLOW} ALLOW · ${b.counts.WARN} WARN · ${b.counts.BLOCK} BLOCK`];
  for (const i of b.items.slice(0, 10)) lines.push(`${i.verdict} ${i.symbol} ${fmtUsd(i.pool.reserveUsd)} liq — ${i.pool.url}\n  ${i.summary}`);
  lines.push('Data provided by CoinGecko');
  try {
    await fetchJson(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', body: { chat_id: chat, text: lines.join('\n'), disable_web_page_preview: true }, retries: 1 });
    return 'sent';
  } catch (e) {
    // never echo the URL (it contains the bot token)
    return `telegram failed: ${errMsg(e).replace(token, '***')}`;
  }
}
