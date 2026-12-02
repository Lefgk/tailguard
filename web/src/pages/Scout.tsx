import { useEffect, useState } from 'react';
import { api } from '../api';
import { go } from '../router';
import type { ScoutBrief, ScoutItem } from '../types';
import { Attribution, CheckCard, CopyJson, ErrorBox, fmtUsd, Memo, Spinner, StatusPill, VerdictBadge } from '../ui';

const ago = (iso: string | null, ref: string) => {
  if (!iso) return '—';
  const h = (Date.parse(ref) - Date.parse(iso)) / 3.6e6;
  return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${h.toFixed(1)} h` : `${Math.round(h / 24)} d`;
};

export function ScoutPage() {
  const [b, setB] = useState<ScoutBrief | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    api.scoutLatest().then(setB).catch((e) => setErr(e.message));
  }, []);

  async function runNow() {
    setBusy(true);
    setErr(null);
    try {
      setB(await api.scoutRun(6));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>New-pool scout</h1>
        <p className="lead">
          The autonomous part: <code>pnpm scout</code> polls CoinGecko’s <b>new_pools</b> and <b>trending_pools</b> for Solana every few minutes, screens each token with every check plus a probe buy quote, and writes a dated brief to <code>briefs/</code>. This page shows the latest brief.
        </p>
      </div>
      <div className="toolbar">
        <button className="btn btn-primary" onClick={runNow} disabled={busy}>
          {busy ? 'Scouting…' : 'Run a scan now'}
        </button>
        {b && !b.empty && <CopyJson data={b} />}
        {b && !b.empty && <span className="muted">Brief generated {new Date(b.generatedAt).toUTCString()}</span>}
      </div>
      {busy && <Spinner label="Polling CoinGecko new & trending pools and screening each token… (keyless: ~1 min)" />}
      {err && <ErrorBox error={err} />}
      {b?.empty && !busy && <div className="card pad">No brief yet. Run <code>pnpm scout --once</code> or press “Run a scan now”.</div>}
      {b && !b.empty && (
        <>
          <div className="stats">
            <div className="stat">
              <span>Screened</span>
              <b>{b.counts.screened}</b>
              <small>of {b.counts.candidates} candidates</small>
            </div>
            <div className="stat stat-allow">
              <span>ALLOW</span>
              <b>{b.counts.ALLOW}</b>
            </div>
            <div className="stat stat-warn">
              <span>WARN</span>
              <b>{b.counts.WARN}</b>
            </div>
            <div className="stat stat-block">
              <span>BLOCK</span>
              <b>{b.counts.BLOCK}</b>
            </div>
            <div className="stat">
              <span>Probe trade</span>
              <b>{b.probe.amountSol} SOL</b>
              <small>quoted on Jupiter per token</small>
            </div>
          </div>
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
                  <th />
                </tr>
              </thead>
              <tbody>
                {b.items.map((i) => (
                  <Row key={i.mint} i={i} b={b} open={open === i.mint} toggle={() => setOpen(open === i.mint ? null : i.mint)} />
                ))}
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
      <tr className={`row-${i.verdict.toLowerCase()}`} onClick={toggle}>
        <td>
          <VerdictBadge verdict={i.verdict} size="sm" />
        </td>
        <td>
          <b>{i.symbol}</b>
          <div className="mono muted small">{i.mint}</div>
        </td>
        <td>
          <a href={i.pool.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
            {i.pool.name}
          </a>
          <div className="muted small">{i.pool.dex}</div>
        </td>
        <td>{fmtUsd(i.pool.reserveUsd)}</td>
        <td>{ago(i.pool.createdAt, b.generatedAt)}</td>
        <td className="why">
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
        <td className="caret">{open ? '▴' : '▾'}</td>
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
              <button className="btn btn-ghost btn-sm" onClick={() => go(`/token/${i.mint}`)}>
                Re-check now →
              </button>
            </div>
            <Memo text={i.memo} />
          </td>
        </tr>
      )}
    </>
  );
}
