import { useEffect, useState } from 'react';
import { api } from '../api';
import { go } from '../router';
import type { DataTier, ScoutBrief, ScoutItem, Verdict } from '../types';
import { Attribution, CheckCard, CopyJson, EmptyState, ErrorBox, fmtUsd, Memo, PageHead, Progress, SourceLegend, Spinner, StatusPill, VerdictBadge } from '../ui';

const ago = (iso: string | null, ref: string) => {
  if (!iso) return '—';
  const h = (Date.parse(ref) - Date.parse(iso)) / 3.6e6;
  return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${h.toFixed(1)} h` : `${Math.round(h / 24)} d`;
};

const VERDICTS: Verdict[] = ['ALLOW', 'WARN', 'BLOCK'];

export function ScoutPage({ tier }: { tier: DataTier | null }) {
  const [b, setB] = useState<ScoutBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [only, setOnly] = useState<Verdict | null>(null);

  useEffect(() => {
    api
      .scoutLatest()
      .then(setB)
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function runNow() {
    setBusy(true);
    setErr(null);
    try {
      setB(await api.scoutRun(6));
      setOnly(null);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const items = b && !b.empty ? b.items.filter((i) => !only || i.verdict === only) : [];

  return (
    <div className="page">
      <PageHead title="New-pool scout">
        The autonomous part: <code>pnpm scout</code> polls CoinGecko’s <b>new_pools</b> and <b>trending_pools</b> for Solana every few minutes, screens each token with every check plus a probe buy quote, and writes a dated brief to <code>briefs/</code>. This page shows the latest brief.
      </PageHead>
      <div className="toolbar">
        <button type="button" className="btn btn-primary btn-lg" onClick={runNow} disabled={busy}>
          {busy ? 'Scouting…' : 'Run a scan now'}
        </button>
        {b && !b.empty && <CopyJson data={b} />}
        {b && !b.empty && (
          <span className="muted">
            Showing the brief generated {new Date(b.generatedAt).toUTCString()} ({ago(b.generatedAt, new Date().toISOString())} ago)
          </span>
        )}
      </div>
      {busy && (
        <Progress
          title="Scouting new and trending pools…"
          tier={tier}
          typical="A scan of 6 pools can take a few minutes."
          steps={[
            { kind: 'coingecko', text: 'new_pools and trending_pools feeds for Solana' },
            { kind: 'coingecko', text: 'pools, liquidity, holders and token info for each candidate' },
            { kind: 'solana-rpc', text: 'mint account of each token: authorities, Token-2022 extensions' },
            { kind: 'jupiter', text: 'probe buy quote for each token' },
          ]}
        />
      )}
      {err && <ErrorBox error={err} />}
      {loading && !busy && <Spinner label="Loading the latest brief…" />}
      {b?.empty && !busy && (
        <EmptyState title="No brief yet">
          <p className="muted">
            Press “Run a scan now”, or run <code>pnpm scout --once</code> in a terminal.
          </p>
        </EmptyState>
      )}
      {b && !b.empty && (
        <>
          <div className="stats">
            <button type="button" className={`stat ${only === null ? 'stat-on' : ''}`} aria-pressed={only === null} onClick={() => setOnly(null)}>
              <span>Screened</span>
              <b>{b.counts.screened}</b>
              <small>of {b.counts.candidates} candidates · show all</small>
            </button>
            {VERDICTS.map((v) => (
              <button type="button" key={v} className={`stat stat-${v.toLowerCase()} ${only === v ? 'stat-on' : ''}`} aria-pressed={only === v} onClick={() => setOnly(only === v ? null : v)}>
                <span>{v}</span>
                <b>{b.counts[v]}</b>
                <small>{only === v ? 'showing only these' : 'click to filter'}</small>
              </button>
            ))}
            <div className="stat">
              <span>Probe trade</span>
              <b>{b.probe.amountSol} SOL</b>
              <small>quoted on Jupiter per token</small>
            </div>
          </div>
          <SourceLegend />
          <div className="card table-card">
            <table className="table">
              <thead>
                <tr>
                  <th>Verdict</th>
                  <th>Token</th>
                  <th>Pool</th>
                  <th>Liquidity</th>
                  <th>Age</th>
                  <th>Why</th>
                  <th>
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <Row key={i.mint} i={i} b={b} open={open === i.mint} toggle={() => setOpen(open === i.mint ? null : i.mint)} />
                ))}
                {items.length === 0 && (
                  <tr className="detail-row">
                    <td colSpan={7} className="muted">
                      {only ? `No ${only} tokens in this brief.` : 'This brief has no screened tokens.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="feeds muted">
            Feeds:{' '}
            {b.feedSources.map((s, k) => (
              <a key={k} href={s.url} target="_blank" rel="noreferrer">
                {s.label} ↗
              </a>
            ))}
          </div>
          <Attribution tier={b.tier} />
        </>
      )}
    </div>
  );
}

function Row({ i, b, open, toggle }: { i: ScoutItem; b: ScoutBrief; open: boolean; toggle: () => void }) {
  const top = i.reasons.slice(0, 3);
  return (
    <>
      <tr className={`row-${i.verdict.toLowerCase()} ${open ? 'row-open' : ''}`} onClick={toggle}>
        <td className="c-verdict">
          <VerdictBadge verdict={i.verdict} size="sm" />
        </td>
        <td className="c-token">
          <b>{i.symbol}</b>
          <div className="mono muted small">{i.mint}</div>
        </td>
        <td className="c-pool">
          <a href={i.pool.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
            {i.pool.name} ↗
          </a>
          <div className="muted small">{i.pool.dex}</div>
        </td>
        <td className="c-liq" data-label="Liquidity">
          {fmtUsd(i.pool.reserveUsd)}
        </td>
        <td className="c-age" data-label="Age">
          {ago(i.pool.createdAt, b.generatedAt)}
        </td>
        <td className="c-why why">
          {top.length ? (
            top.map((r, k) => (
              <div key={k} className="why-line">
                <StatusPill status={r.status} /> {r.title}
              </div>
            ))
          ) : (
            <span className="muted">all checks passed</span>
          )}
        </td>
        <td className="c-caret">
          <button
            type="button"
            className="icon-btn"
            aria-expanded={open}
            aria-label={`${open ? 'Hide' : 'Show'} all checks for ${i.symbol}`}
            onClick={(e) => {
              e.stopPropagation();
              toggle();
            }}
          >
            <svg className={open ? 'chev chev-up' : 'chev'} viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="m3.5 6 4.5 4.5L12.5 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </td>
      </tr>
      {open && (
        <tr className="detail-row">
          <td colSpan={7}>
            <div className="grid">
              {i.checks.map((c, k) => (
                <CheckCard key={k} c={c} />
              ))}
            </div>
            <div className="row-links">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(`/token/${i.mint}`)}>
                Re-check now →
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(`/preflight?in=${b.probe.inputMint}&out=${i.mint}&amount=${b.probe.amountSol}&run=1`)}>
                Preflight a {b.probe.amountSol} SOL buy →
              </button>
            </div>
            <Memo text={i.memo} />
          </td>
        </tr>
      )}
    </>
  );
}
