import { Fragment, useEffect, useState, type ReactNode } from 'react';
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

function VerdictIcon({ verdict }: { verdict: Verdict | null }) {
  return (
    <svg className="hero-icon" viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="currentColor" opacity="0.16" />
      <circle cx="24" cy="24" r="22" fill="none" stroke="currentColor" strokeWidth="2.5" />
      {verdict === 'ALLOW' && <path d="m15 24.5 6.2 6.2L33.5 17.5" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
      {verdict === 'WARN' && <path d="M24 13v14M24 34v.5" fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" />}
      {verdict === 'BLOCK' && <path d="m16.5 16.5 15 15m0-15-15 15" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />}
      {verdict === null && <path d="M16 24h16" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />}
    </svg>
  );
}

const TALLY: { status: Status; word: string }[] = [
  { status: 'block', word: 'block' },
  { status: 'warn', word: 'warn' },
  { status: 'pass', word: 'pass' },
  { status: 'unknown', word: 'unknown' },
];

/** The verdict is the loudest element of any result: icon + big word, then what was checked, then the tally. */
export function VerdictHero({
  verdict,
  title,
  sub,
  summary,
  children,
  json,
  checks,
}: {
  verdict: Verdict | null;
  title: ReactNode;
  sub?: string;
  summary: ReactNode;
  children?: ReactNode;
  json: unknown;
  checks?: CheckResult[];
}) {
  const key = (verdict ?? 'none').toLowerCase();
  return (
    <section className={`hero hero-${key}`} aria-label={`Verdict: ${verdict ?? 'none'}`}>
      <div className="hero-verdict">
        <VerdictIcon verdict={verdict} />
        <div>
          <div className="hero-kicker">Verdict</div>
          <div className="hero-word">{verdict ?? '—'}</div>
        </div>
      </div>
      <div className="hero-main">
        <div className="hero-title">{title}</div>
        <div className="hero-sub">{sub ?? (verdict ? VERDICT_TEXT[verdict] : '')}</div>
        {checks && checks.length > 0 && (
          <div className="tally" aria-label="Checks by status">
            {TALLY.map((t) => {
              const n = checks.filter((c) => c.status === t.status).length;
              return n ? (
                <span key={t.status} className={`pill pill-${t.status}`}>
                  {n} {t.word}
                </span>
              ) : null;
            })}
          </div>
        )}
      </div>
      <div className="hero-right">
        {children}
        <CopyJson data={json} />
      </div>
      <div className="hero-summary">{summary}</div>
    </section>
  );
}

export function CopyJson({ data }: { data: unknown }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost"
      title="Copy the full machine-readable report (what an agent receives)"
      onClick={async () => {
        await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      <span aria-live="polite">{done ? '✓ Copied' : 'Copy as JSON'}</span>
    </button>
  );
}

const STATUS_LABEL: Record<Status, string> = { pass: 'PASS', warn: 'WARN', block: 'BLOCK', unknown: 'UNKNOWN' };
const STATUS_GLYPH: Record<Status, string> = { pass: '✓', warn: '!', block: '✕', unknown: '?' };
export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`pill pill-${status}`}>
      <span aria-hidden="true">{STATUS_GLYPH[status]}</span> {STATUS_LABEL[status]}
    </span>
  );
}

const KIND_LABEL: Record<Source['kind'], string> = { coingecko: 'CoinGecko', geckoterminal: 'CoinGecko · GeckoTerminal', jupiter: 'Jupiter', 'solana-rpc': 'Solana RPC' };
export function SourceLinks({ sources, label = 'Sources' }: { sources: Source[]; label?: string | null }) {
  const seen = new Set<string>();
  const uniq = sources.filter((s) => (seen.has(s.label + s.url) ? false : (seen.add(s.label + s.url), true)));
  if (!uniq.length) return null;
  return (
    <div className="sources">
      {label && <span className="sources-label">{label}</span>}
      {uniq.map((s, i) => (
        <a key={i} className={`src src-${s.kind}`} href={s.url} target="_blank" rel="noreferrer" title={s.url} aria-label={`${KIND_LABEL[s.kind]} source: ${s.label} (opens in a new tab)`}>
          <span className="src-dot" aria-hidden="true" />
          <span className="src-kind">{KIND_LABEL[s.kind]}</span>
          <span className="src-label">{s.label.replace(/^(CoinGecko onchain|CoinGecko|Jupiter|Solana RPC) · /, '')}</span>
          <span className="src-arrow" aria-hidden="true">
            ↗
          </span>
        </a>
      ))}
    </div>
  );
}

/** One line that tells a first-time viewer the numbers are clickable, and which colour is which provider. */
export function SourceLegend() {
  return (
    <div className="legend">
      <span>
        <b>Every number below links to its source.</b> Click a value or a source chip to open the raw response:
      </span>
      <span className="legend-keys">
        <span className="src-key src-coingecko">
          <span className="src-dot" aria-hidden="true" /> CoinGecko
        </span>
        <span className="src-key src-solana-rpc">
          <span className="src-dot" aria-hidden="true" /> Solana RPC
        </span>
        <span className="src-key src-jupiter">
          <span className="src-dot" aria-hidden="true" /> Jupiter
        </span>
      </span>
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
          <a href={c.sources[0].url} target="_blank" rel="noreferrer" title={`Open source: ${c.sources[0].label}`}>
            {c.display}
            <span className="ext" aria-hidden="true">
              ↗
            </span>
          </a>
        ) : (
          c.display
        )}
      </div>
      <div className="check-detail">{c.detail}</div>
      <div className="check-threshold">
        <b>Policy</b> {c.threshold}
      </div>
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
            <h3 className="group-title">
              {g.title} <span className="group-count">{g.checks.length}</span>
            </h3>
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

/** "Why this verdict": the non-passing checks, coloured by status; an explicit all-clear line when there are none. */
export function Reasons({ reasons }: { reasons: Reason[] }) {
  return (
    <section className="why-block" aria-label="Why this verdict">
      <h3 className="group-title">Why this verdict</h3>
      {reasons.length === 0 ? (
        <ul className="reasons">
          <li className="reason reason-pass">
            <StatusPill status="pass" />
            <span>No check raised a warning or a block under the active policy.</span>
          </li>
        </ul>
      ) : (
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
      )}
    </section>
  );
}

/** Minimal markdown renderer for memos: **bold**, _italic_, [text](url), "- " bullets. */
export function Memo({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const lines = text.split('\n');
  return (
    <div className="card memo">
      <div className="memo-head">
        <div>
          <h3>Agent memo</h3>
          <span className="muted">Deterministic text built only from the checks above — every value links to its source.</span>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>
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
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" /> {label}
    </div>
  );
}

/** Seconds since mount, ticking once per second. */
function useElapsed(): number {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = window.setInterval(() => setS(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);
  return s;
}

export interface ProgressStep {
  kind: Source['kind'];
  text: string;
}

/**
 * Loading card for the slow calls: says what is being fetched from which provider and shows elapsed time,
 * so a rate-limited keyless run does not look like a hang. The step list is what the server fetches, not live progress.
 */
export function Progress({ title, steps, tier, typical }: { title: string; steps: ProgressStep[]; tier?: DataTier | null; typical?: string }) {
  const s = useElapsed();
  const keyless = !tier || tier.coingecko === 'keyless';
  const clock = s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return (
    <div className="card progress">
      <div className="progress-head">
        <span className="spinner" aria-hidden="true" />
        <b role="status">{title}</b>
        <span className="progress-time" aria-hidden="true">
          {clock} elapsed
        </span>
      </div>
      <div className="progress-bar" aria-hidden="true">
        <i />
      </div>
      <ul className="progress-steps">
        {steps.map((st, i) => (
          <li key={i} className={`src-key src-${st.kind}`}>
            <span className="src-dot" aria-hidden="true" />
            <span>
              <b>{KIND_LABEL[st.kind]}</b> <span className="progress-what">{st.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="progress-note">
        {keyless ? (
          <>
            Keyless CoinGecko tier allows about 10 calls a minute, so requests queue up. {typical}
            {s >= 15 && <b> Still working — it is waiting on the rate limit, not stuck.</b>}
          </>
        ) : (
          <>
            {typical}
            {s >= 15 && <b> Still working — waiting on upstream APIs.</b>}
          </>
        )}
      </p>
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: string; onRetry?: () => void }) {
  return (
    <div className="error" role="alert">
      <span className="error-icon" aria-hidden="true">
        !
      </span>
      <div className="error-text">
        <b>That did not work</b>
        <span>{error}</span>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card empty">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

export function PageHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="page-head">
      <h1>{title}</h1>
      <p className="lead">{children}</p>
    </div>
  );
}

export function Mono({ children }: { children: ReactNode }) {
  return <code className="mono">{children}</code>;
}
