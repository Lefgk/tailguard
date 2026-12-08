import { useEffect, useRef, useState } from 'react';
import { api, PRESETS } from '../api';
import { go, type Route } from '../router';
import type { DataTier, DiligenceReport, ScoutBrief } from '../types';
import { Attribution, CheckGroups, EmptyState, ErrorBox, fmtUsd, Memo, Mono, PageHead, Progress, Reasons, SourceLegend, VerdictBadge, VerdictHero } from '../ui';

export function TokenPage({ route, tier }: { route: Route; tier: DataTier | null }) {
  const [input, setInput] = useState(route.arg ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [r, setR] = useState<DiligenceReport | null>(null);
  const [brief, setBrief] = useState<ScoutBrief | null>(null);
  const [nonce, setNonce] = useState(0); // re-run when the same mint is submitted again (the hash does not change)

  const out = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (busy || r || err) out.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [busy, r, err]);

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
  }, [route.arg, nonce]);

  const groups = r
    ? [
        { title: 'Market & liquidity', checks: r.checks.filter((c) => ['liquidity', 'age', 'gt_score'].includes(c.id)) },
        { title: 'On-chain controls', checks: r.checks.filter((c) => ['authorities', 'token2022_extensions'].includes(c.id)) },
        { title: 'Holders & flags', checks: r.checks.filter((c) => ['holders', 'honeypot'].includes(c.id)) },
      ]
    : [];

  return (
    <div className="page">
      <PageHead title="Token due diligence">Everything TailGuard can verify about one Solana token, with a link behind every number.</PageHead>
      <form
        className="card form form-inline"
        onSubmit={(e) => {
          e.preventDefault();
          const p = PRESETS.find((x) => x.symbol === input.trim().toUpperCase());
          const mint = p ? p.mint : input.trim();
          if (!mint) return;
          if (mint === route.arg) setNonce((n) => n + 1);
          else go(`/token/${encodeURIComponent(mint)}`);
        }}
      >
        <div className="field grow">
          <label htmlFor="tk-mint">Token mint address</label>
          <input id="tk-mint" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste a Solana mint address (or SOL, BONK, JUP, WIF)" spellCheck={false} />
        </div>
        <button className="btn btn-primary btn-lg" disabled={busy || !input.trim()}>
          {busy ? 'Checking…' : 'Check token'}
        </button>
        <div className="chips chips-row" aria-label="Example tokens">
          <span className="chips-label">Examples</span>
          {PRESETS.filter((p) => p.symbol !== 'SOL').map((p) => (
            <button type="button" key={p.symbol} className="chip" onClick={() => go(`/token/${p.mint}`)}>
              {p.symbol}
            </button>
          ))}
          {brief?.items?.slice(0, 4).map((i) => (
            <button type="button" key={i.mint} className="chip chip-fresh" title={`From the scout brief: ${i.mint}`} onClick={() => go(`/token/${i.mint}`)}>
              <span className="chip-new">new pool</span> {i.symbol}
            </button>
          ))}
        </div>
      </form>

      <div ref={out} className="result">
      {busy && (
        <Progress
          title="Checking token…"
          tier={tier}
          typical="Well-known tokens take a few seconds; a fresh-pool token can take up to a minute."
          steps={[
            { kind: 'coingecko', text: 'token info (holders, trust score, honeypot flag), top pools and liquidity, price' },
            { kind: 'solana-rpc', text: 'mint account: mint and freeze authority, Token-2022 extensions' },
          ]}
        />
      )}
      {err && <ErrorBox error={err} onRetry={() => setNonce((n) => n + 1)} />}
      {r && (
        <>
          <VerdictHero verdict={r.verdict} json={r} summary={r.summary} checks={r.checks} title={<>Due diligence: {r.token.symbol}</>}>
            <button type="button" className="btn btn-ghost" onClick={() => go(`/preflight?in=So11111111111111111111111111111111111111112&out=${r.token.mint}&amount=0.5&run=1`)}>
              Preflight a 0.5 SOL buy →
            </button>
          </VerdictHero>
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
          <Reasons reasons={r.reasons} />
          <SourceLegend />
          <CheckGroups groups={groups} />
          <Memo text={r.memo} />
          <Attribution tier={r.tier} />
        </>
      )}
      </div>
      {!r && !busy && !err && (
        <EmptyState title={brief?.items?.length ? 'Try a token the scout just found' : 'Nothing checked yet'}>
          {brief?.items?.length ? (
            <div className="mini-list">
              {brief.items.slice(0, 6).map((i) => (
                <button type="button" key={i.mint} className="mini-row" onClick={() => go(`/token/${i.mint}`)}>
                  <VerdictBadge verdict={i.verdict} size="sm" /> <b>{i.symbol}</b> <span className="mono muted">{i.mint}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="muted">Paste a Solana mint address above, or pick one of the example tokens.</p>
          )}
        </EmptyState>
      )}
    </div>
  );
}
