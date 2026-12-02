import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { go, type Route } from '../router';
import type { WalletHolding, WalletScanReport } from '../types';
import { Attribution, CheckCard, CopyJson, ErrorBox, fmtNum, fmtUsd, Mono, SourceLinks, Spinner, VerdictBadge } from '../ui';

export function WalletPage({ route }: { route: Route }) {
  const { publicKey } = useWallet();
  const [addr, setAddr] = useState(route.arg ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [r, setR] = useState<WalletScanReport | null>(null);

  useEffect(() => {
    if (publicKey && !addr) setAddr(publicKey.toBase58());
  }, [publicKey]);

  useEffect(() => {
    if (!route.arg) return;
    setAddr(route.arg);
    let cancel = false;
    setBusy(true);
    setErr(null);
    setR(null);
    api
      .wallet(route.arg, Number(route.params.get('max') ?? 6))
      .then((x) => !cancel && setR(x))
      .catch((e) => !cancel && setErr(e.message))
      .finally(() => !cancel && setBusy(false));
    return () => {
      cancel = true;
    };
  }, [route.arg]);

  return (
    <div className="page">
      <div className="page-head">
        <h1>Wallet risk scan</h1>
        <p className="lead">Connect a wallet or paste any public address. TailGuard lists its SPL and Token-2022 holdings straight from Solana, values them with CoinGecko and ranks the riskiest first. Read-only — nothing to sign.</p>
      </div>
      <form
        className="card form form-inline"
        onSubmit={(e) => {
          e.preventDefault();
          go(`/wallet/${addr.trim()}`);
        }}
      >
        <div className="field grow">
          <label>Wallet public key</label>
          <input value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="Paste any Solana address (read-only)" spellCheck={false} />
        </div>
        <button className="btn btn-primary" disabled={busy || !addr.trim()}>
          {busy ? 'Scanning…' : 'Scan wallet'}
        </button>
        <span className="or">or</span>
        <WalletMultiButton />
      </form>

      {busy && <Spinner label="getTokenAccountsByOwner (Token + Token-2022) → CoinGecko prices → due diligence on the largest holdings… (keyless mode takes ~30–60 s)" />}
      {err && <ErrorBox error={err} />}
      {r && (
        <>
          <div className={`hero hero-${(r.worstVerdict ?? 'ALLOW').toLowerCase()}`}>
            <div className="hero-left">
              {r.worstVerdict ? <VerdictBadge verdict={r.worstVerdict} /> : <span className="verdict verdict-lg">—</span>}
              <div>
                <div className="hero-title">
                  <Mono>{r.wallet}</Mono>
                </div>
                <div className="hero-sub">Worst verdict among scanned holdings</div>
              </div>
            </div>
            <div className="hero-right">
              <CopyJson data={r} />
            </div>
            <div className="hero-summary">
              {r.summary} SOL balance: {fmtNum(r.solBalance)} · {r.totals.tokenAccounts} token accounts · {r.totals.priced} priced by CoinGecko.
            </div>
          </div>
          <SourceLinks sources={r.sources} />
          <div className="holdings">
            {r.holdings.slice(0, 30).map((h) => (
              <HoldingRow key={h.mint} h={h} />
            ))}
            {r.holdings.length > 30 && <div className="muted pad">+ {r.holdings.length - 30} more tokens without a CoinGecko price (dust/spam) not shown.</div>}
          </div>
          <Attribution tier={r.tier} />
        </>
      )}
    </div>
  );
}

function HoldingRow({ h }: { h: WalletHolding }) {
  const [open, setOpen] = useState(false);
  const rep = h.report;
  return (
    <div className={`card holding ${rep ? `holding-${rep.verdict.toLowerCase()}` : 'holding-none'}`}>
      <button className="holding-row" onClick={() => rep && setOpen(!open)} disabled={!rep}>
        <span className="h-verdict">{rep ? <VerdictBadge verdict={rep.verdict} size="sm" /> : <span className="pill pill-muted">NOT SCANNED</span>}</span>
        <span className="h-token">
          {rep?.token.imageUrl ? <img src={rep.token.imageUrl} alt="" /> : null}
          <b>{rep?.token.symbol ?? '—'}</b>
          <span className="mono muted h-mint">{h.mint}</span>
        </span>
        <span className="h-amt">{fmtNum(h.uiAmount)}</span>
        <span className="h-val">{fmtUsd(h.valueUsd)}</span>
        <span className="h-sum">{rep ? rep.summary : h.note}</span>
        {rep && <span className="h-caret">{open ? '▴' : '▾'}</span>}
      </button>
      {open && rep && (
        <div className="holding-body">
          <div className="grid">
            {rep.checks.map((c, i) => (
              <CheckCard key={i} c={c} />
            ))}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => go(`/token/${h.mint}`)}>
            Open full due diligence →
          </button>
        </div>
      )}
    </div>
  );
}
