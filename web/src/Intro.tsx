import { PRESETS } from './api';
import type { ScoutBrief, Verdict } from './types';
import { VerdictBadge } from './ui';

const SOL = PRESETS[0].mint;
const BONK = PRESETS[2].mint;

/** Fallback when the API has no brief: the BLOCK row of the committed brief briefs/2026-12-02T04-11Z.md. */
const SAVED = { symbol: 'APPLE', mint: 'HgvruwNvueGDKCMidzDjKheqrxFqmX2sohrS5pqVfgeo', verdict: 'BLOCK' as Verdict, amountSol: 0.25, date: '2026-12-02T04:11:00Z' };

interface Example {
  href: string;
  title: string;
  sub: string;
  verdict?: Verdict;
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function examples(brief: ScoutBrief | null): Example[] {
  const live = brief && !brief.empty && brief.items?.length ? brief : null;
  const risky = live?.items.find((i) => i.verdict === 'BLOCK') ?? live?.items.find((i) => i.verdict === 'WARN');
  const fresh = risky && live ? { symbol: risky.symbol, mint: risky.mint, verdict: risky.verdict, amountSol: live.probe.amountSol, date: live.generatedAt } : SAVED;
  return [
    {
      href: `#/preflight?in=${SOL}&out=${BONK}&amount=1&run=1`,
      title: '1 SOL → BONK',
      sub: 'Swap preflight on a deep, old token · expected verdict',
      verdict: 'ALLOW',
    },
    {
      href: `#/preflight?in=${SOL}&out=${fresh.mint}&amount=${fresh.amountSol}&run=1`,
      title: `${fresh.amountSol} SOL → ${fresh.symbol}`,
      sub: `Fresh-pool token · verdict in the scout brief of ${day(fresh.date)}, re-checked live`,
      verdict: fresh.verdict,
    },
    {
      href: '#/scout',
      title: 'Scout feed',
      sub: live ? `${live.counts.screened} new and trending pools screened: ${live.counts.ALLOW} ALLOW · ${live.counts.WARN} WARN · ${live.counts.BLOCK} BLOCK` : 'New and trending pools screened by the autonomous scout',
    },
  ];
}

/**
 * What TailGuard is plus one-click examples. Full version on a page with nothing loaded yet,
 * a one-line strip of the same examples once a result is on screen.
 */
export function Intro({ brief, compact, onPick }: { brief: ScoutBrief | null; compact: boolean; onPick: (href: string) => void }) {
  const ex = examples(brief);
  const cards = (
    <div className="try-list">
      {ex.map((e) => (
        <a key={e.href} className="try" href={e.href} onClick={() => onPick(e.href)}>
          <span className="try-top">
            <b>{e.title}</b>
            {e.verdict ? <VerdictBadge verdict={e.verdict} size="sm" /> : <span className="try-go">Open</span>}
          </span>
          {!compact && <span className="try-sub">{e.sub}</span>}
        </a>
      ))}
    </div>
  );
  if (compact)
    return (
      <section className="intro intro-compact" aria-label="One-click examples">
        <span className="eyebrow">Try</span>
        {cards}
      </section>
    );
  return (
    <section className="intro" aria-label="What TailGuard does">
      <div className="intro-copy">
        <p className="intro-h">Pre-trade guardrail for long-tail Solana tokens</p>
        <p className="intro-p">
          Before you or your agent signs a swap, TailGuard answers <VerdictBadge verdict="ALLOW" size="sm" /> <VerdictBadge verdict="WARN" size="sm" /> or <VerdictBadge verdict="BLOCK" size="sm" /> — and every number links to its CoinGecko, Solana RPC or
          Jupiter source.
        </p>
        <ol className="how">
          <li>
            <b>1 · Quote</b> the exact swap on Jupiter
          </li>
          <li>
            <b>2 · Cross-check</b> CoinGecko market data and the mint on Solana
          </li>
          <li>
            <b>3 · Verdict</b> under a fixed policy, with sources
          </li>
        </ol>
        <p className="intro-facts">
          <span className="lock">
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2h.5A1.5 1.5 0 0 1 13.5 8.5v5A1.5 1.5 0 0 1 12 15H4a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 4 7zm1.6 0h3.8V5a1.9 1.9 0 0 0-3.8 0z" fill="currentColor" />
            </svg>
            Read-only: never signs or sends a transaction
          </span>
          <span>Same checks from the CLI and the MCP server for agents</span>
        </p>
      </div>
      <div className="intro-try">
        <span className="eyebrow">Try it in one click</span>
        {cards}
      </div>
    </section>
  );
}
