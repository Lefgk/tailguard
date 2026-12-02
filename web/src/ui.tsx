import { Fragment, useState, type ReactNode } from 'react';
import type { CheckResult, DataTier, Reason, Source, Status, Verdict } from './types';

export const fmtUsd = (n: number | null | undefined): string => {
  if (n == null || !Number.isFinite(n)) return '—';
  const a = Math.abs(n);
  if (a >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  if (a >= 1) return `$${n.toFixed(2)}`;
  if (a === 0) return '$0';
  return `$${n.toPrecision(4)}`;
};
export const fmtNum = (n: number | null | undefined): string =>
  n == null || !Number.isFinite(n) ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: n >= 100 ? 2 : 6 });

const VERDICT_TEXT: Record<Verdict, string> = {
  ALLOW: 'No red flags under the active policy.',
  WARN: 'Proceed only if you understand the flagged risks.',
  BLOCK: 'Do not trade: at least one hard limit is broken.',
};

export function VerdictBadge({ verdict, size = 'lg' }: { verdict: Verdict; size?: 'lg' | 'sm' }) {
  return <span className={`verdict verdict-${verdict.toLowerCase()} verdict-${size}`}>{verdict}</span>;
}

export function VerdictHero({ verdict, title, summary, children, json }: { verdict: Verdict; title: ReactNode; summary: string; children?: ReactNode; json: unknown }) {
  return (
    <div className={`hero hero-${verdict.toLowerCase()}`}>
      <div className="hero-left">
        <VerdictBadge verdict={verdict} />
        <div>
          <div className="hero-title">{title}</div>
          <div className="hero-sub">{VERDICT_TEXT[verdict]}</div>
        </div>
      </div>
      <div className="hero-right">
        {children}
        <CopyJson data={json} />
      </div>
      <div className="hero-summary">{summary}</div>
    </div>
  );
}

export function CopyJson({ data }: { data: unknown }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn btn-ghost"
      onClick={async () => {
        await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? '✓ Copied' : 'Copy as JSON'}
    </button>
  );
}

const STATUS_LABEL: Record<Status, string> = { pass: 'PASS', warn: 'WARN', block: 'BLOCK', unknown: 'UNKNOWN' };
export function StatusPill({ status }: { status: Status }) {
  return <span className={`pill pill-${status}`}>{STATUS_LABEL[status]}</span>;
}

const KIND_LABEL: Record<Source['kind'], string> = { coingecko: 'CoinGecko', geckoterminal: 'CoinGecko · GeckoTerminal', jupiter: 'Jupiter', 'solana-rpc': 'Solana RPC' };
export function SourceLinks({ sources }: { sources: Source[] }) {
  const seen = new Set<string>();
  const uniq = sources.filter((s) => (seen.has(s.label + s.url) ? false : (seen.add(s.label + s.url), true)));
  if (!uniq.length) return null;
  return (
    <div className="sources">
      {uniq.map((s, i) => (
        <a key={i} className={`src src-${s.kind}`} href={s.url} target="_blank" rel="noreferrer" title={s.url}>
          <span className="src-kind">{KIND_LABEL[s.kind]}</span>
          <span className="src-label">{s.label.replace(/^(CoinGecko onchain|CoinGecko|Jupiter|Solana RPC) · /, '')}</span>
          <span className="src-arrow">↗</span>
        </a>
      ))}
    </div>
  );
}

export function CheckCard({ c }: { c: CheckResult }) {
  return (
    <div className={`card check check-${c.status}`}>
      <div className="check-head">
        <StatusPill status={c.status} />
        <span className="check-title">{c.title}</span>
        {c.subject && <span className="check-subject">{c.subject}</span>}
      </div>
      <div className="check-value">
        {c.sources[0] ? (
          <a href={c.sources[0].url} target="_blank" rel="noreferrer" title={`Source: ${c.sources[0].label}`}>
            {c.display}
          </a>
        ) : (
          c.display
        )}
      </div>
      <div className="check-detail">{c.detail}</div>
      <div className="check-threshold">Policy: {c.threshold}</div>
      <SourceLinks sources={c.sources} />
    </div>
  );
}

export function CheckGroups({ groups }: { groups: { title: string; checks: CheckResult[] }[] }) {
  return (
    <>
      {groups
        .filter((g) => g.checks.length)
        .map((g) => (
          <section key={g.title} className="group">
            <h3 className="group-title">{g.title}</h3>
            <div className="grid">
              {g.checks.map((c, i) => (
                <CheckCard key={c.id + i} c={c} />
              ))}
            </div>
          </section>
        ))}
    </>
  );
}

export function Reasons({ reasons }: { reasons: Reason[] }) {
  if (!reasons.length) return null;
  return (
    <ul className="reasons">
      {reasons.map((r, i) => (
        <li key={i} className={`reason reason-${r.status}`}>
          <StatusPill status={r.status} />
          <span>
            <b>
              {r.title}
              {r.subject ? ` (${r.subject})` : ''}:
            </b>{' '}
            {r.detail}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Minimal markdown renderer for memos: **bold**, _italic_, [text](url), "- " bullets. */
export function Memo({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const lines = text.split('\n');
  return (
    <div className="card memo">
      <div className="memo-head">
        <h3>Agent memo</h3>
        <span className="muted">Deterministic text built only from the checks above — every value links to its source.</span>
        <button className="btn btn-ghost btn-sm" onClick={() => setOpen(!open)}>
          {open ? 'Hide' : 'Show'} memo
        </button>
      </div>
      {open && (
        <div className="memo-body">
          {lines.map((l, i) =>
            l.startsWith('- ') ? (
              <div key={i} className="memo-li">
                • {inline(l.slice(2))}
              </div>
            ) : l.trim() === '' ? (
              <div key={i} className="memo-gap" />
            ) : (
              <div key={i}>{inline(l)}</div>
            ),
          )}
        </div>
      )}
    </div>
  );
}

function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[((?:\\.|[^\]])+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|_([^_]+)_/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(<Fragment key={k++}>{s.slice(last, m.index)}</Fragment>);
    if (m[1] !== undefined)
      out.push(
        <a key={k++} href={m[2]} target="_blank" rel="noreferrer">
          {m[1].replace(/\\([\[\]])/g, '$1')}
        </a>,
      );
    else if (m[3] !== undefined) out.push(<b key={k++}>{m[3]}</b>);
    else if (m[4] !== undefined) out.push(<i key={k++}>{inline(m[4])}</i>);
    last = re.lastIndex;
  }
  if (last < s.length) out.push(<Fragment key={k++}>{s.slice(last)}</Fragment>);
  return out;
}

/** CoinGecko attribution (per brand.coingecko.com attribution guide): text + link, close to the data. */
export function Attribution({ tier }: { tier?: DataTier | null }) {
  return (
    <div className="attribution">
      <span>
        Data provided by{' '}
        <a href="https://www.coingecko.com/en/api?utm_source=tailguard&utm_medium=referral" target="_blank" rel="noreferrer">
          CoinGecko
        </a>
        {tier?.coingecko === 'keyless' && (
          <>
            {' '}
            · On-chain data provided by{' '}
            <a href="https://www.geckoterminal.com/?utm_source=tailguard&utm_medium=referral" target="_blank" rel="noreferrer">
              GeckoTerminal
            </a>
          </>
        )}
      </span>
      {tier && (
        <span className="muted">
          Source tier: {tier.label} · Solana RPC: {tier.rpc} · Quotes: Jupiter
        </span>
      )}
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="loading">
      <span className="spinner" /> {label}
    </div>
  );
}

export function ErrorBox({ error }: { error: string }) {
  return <div className="error">⚠ {error}</div>;
}

export function Mono({ children }: { children: ReactNode }) {
  return <code className="mono">{children}</code>;
}
