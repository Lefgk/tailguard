import { useEffect, useState } from 'react';
import { api, PRESETS } from '../api';
import { go, type Route } from '../router';
import type { DiligenceReport, ScoutBrief } from '../types';
import { Attribution, CheckGroups, ErrorBox, fmtUsd, Memo, Mono, Reasons, Spinner, VerdictBadge, VerdictHero } from '../ui';

export function TokenPage({ route }: { route: Route }) {
  const [input, setInput] = useState(route.arg ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [r, setR] = useState<DiligenceReport | null>(null);
  const [brief, setBrief] = useState<ScoutBrief | null>(null);

  useEffect(() => {
    api.scoutLatest().then(setBrief).catch(() => {});
  }, []);

  useEffect(() => {
    if (!route.arg) return;
    setInput(route.arg);
    let cancel = false;
    setBusy(true);
    setErr(null);
    setR(null);
    api
      .token(route.arg)
      .then((x) => !cancel && setR(x))
      .catch((e) => !cancel && setErr(e.message))
      .finally(() => !cancel && setBusy(false));
    return () => {
      cancel = true;
    };
  }, [route.arg]);

  const groups = r
    ? [
        { title: 'Market & liquidity', checks: r.checks.filter((c) => ['liquidity', 'age', 'gt_score'].includes(c.id)) },
        { title: 'On-chain controls', checks: r.checks.filter((c) => ['authorities', 'token2022_extensions'].includes(c.id)) },
        { title: 'Holders & flags', checks: r.checks.filter((c) => ['holders', 'honeypot'].includes(c.id)) },
      ]
    : [];

  return (
    <div className="page">
      <div className="page-head">
        <h1>Token due diligence</h1>
        <p className="lead">Everything TailGuard can verify about one Solana token, with a link behind every number.</p>
      </div>
      <form
        className="card form form-inline"
        onSubmit={(e) => {
          e.preventDefault();
          const p = PRESETS.find((x) => x.symbol === input.trim().toUpperCase());
          go(`/token/${p ? p.mint : input.trim()}`);
        }}
      >
        <div className="field grow">
          <label>Token mint address</label>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste a Solana mint address (or SOL, BONK, JUP, WIF)" spellCheck={false} />
        </div>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Checking…' : 'Check token'}
        </button>
        <div className="chips chips-row">
          {PRESETS.filter((p) => p.symbol !== 'SOL').map((p) => (
            <button type="button" key={p.symbol} className="chip" onClick={() => go(`/token/${p.mint}`)}>
              {p.symbol}
            </button>
          ))}
          {brief?.items?.slice(0, 4).map((i) => (
            <button type="button" key={i.mint} className="chip chip-fresh" title={i.mint} onClick={() => go(`/token/${i.mint}`)}>
              🆕 {i.symbol}
            </button>
          ))}
        </div>
      </form>

      {busy && <Spinner label="Reading CoinGecko token info & pools and the mint account on Solana…" />}
      {err && <ErrorBox error={err} />}
      {r && (
        <>
          <div className="token-head card">
            {r.token.imageUrl ? <img src={r.token.imageUrl} alt="" /> : <div className="token-ph">{r.token.symbol.slice(0, 2)}</div>}
            <div className="token-id">
              <div className="token-name">
                {r.token.name} <span className="muted">{r.token.symbol}</span>
              </div>
              <Mono>{r.token.mint}</Mono>
              <div className="token-links">
                <a href={r.token.links.geckoterminal} target="_blank" rel="noreferrer">
                  GeckoTerminal ↗
                </a>
                {r.token.links.coingecko && (
                  <a href={r.token.links.coingecko} target="_blank" rel="noreferrer">
                    CoinGecko ↗
                  </a>
                )}
                <a href={r.token.links.explorer} target="_blank" rel="noreferrer">
                  Solana Explorer ↗
                </a>
              </div>
            </div>
            <div className="token-stats">
              <div className="kv">
                <span>Price</span>
                <b>{r.token.priceSource ? <a href={r.token.priceSource.url} target="_blank" rel="noreferrer">{fmtUsd(r.token.priceUsd)}</a> : '—'}</b>
              </div>
              <div className="kv">
                <span>Program</span>
                <b>{r.token.program === 'spl-token-2022' ? 'Token-2022' : r.token.program === 'spl-token' ? 'SPL Token' : '—'}</b>
              </div>
              <div className="kv">
                <span>Decimals</span>
                <b>{r.token.decimals ?? '—'}</b>
              </div>
            </div>
          </div>
          <VerdictHero verdict={r.verdict} json={r} summary={r.summary} title={<>Due diligence: {r.token.symbol}</>}>
            <button className="btn btn-ghost" onClick={() => go(`/preflight?in=So11111111111111111111111111111111111111112&out=${r.token.mint}&amount=0.5&run=1`)}>
              Preflight a 0.5 SOL buy →
            </button>
          </VerdictHero>
          <Reasons reasons={r.reasons} />
          <CheckGroups groups={groups} />
          <Memo text={r.memo} />
          <Attribution tier={r.tier} />
        </>
      )}
      {!r && !busy && !err && brief?.items?.length ? (
        <div className="card hint">
          <h3>Try a token the scout just found</h3>
          <div className="mini-list">
            {brief.items.slice(0, 6).map((i) => (
              <button key={i.mint} className="mini-row" onClick={() => go(`/token/${i.mint}`)}>
                <VerdictBadge verdict={i.verdict} size="sm" /> <b>{i.symbol}</b> <span className="mono muted">{i.mint}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
