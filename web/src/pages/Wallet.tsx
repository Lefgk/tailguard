import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { go, type Route } from '../router';
import type { DataTier, WalletHolding, WalletScanReport } from '../types';
import { Attribution, CheckCard, EmptyState, ErrorBox, fmtNum, fmtUsd, Mono, PageHead, Progress, SourceLinks, VerdictBadge, VerdictHero } from '../ui';

/** The large public wallet used in the README judge demo. */
const DEMO_WALLET = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';

export function WalletPage({ route, tier }: { route: Route; tier: DataTier | null }) {
  const { publicKey } = useWallet();
  const [addr, setAddr] = useState(route.arg ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [r, setR] = useState<WalletScanReport | null>(null);
  const [nonce, setNonce] = useState(0); // re-run when the same address is submitted again (the hash does not change)

  const out = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (busy || r || err) out.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [busy, r, err]);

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
      .wallet(route.arg, Number(route.params.get('max')) || 6)
      .then((x) => !cancel && setR(x))
      .catch((e) => !cancel && setErr(e.message))
      .finally(() => !cancel && setBusy(false));
    return () => {
      cancel = true;
    };
  }, [route.arg, nonce]);

  return (
    <div className="page">
      <PageHead title="Wallet risk scan">Connect a wallet or paste any public address. TailGuard lists its SPL and Token-2022 holdings straight from Solana, values them with CoinGecko and ranks the riskiest first. Read-only — nothing to sign.</PageHead>
      <form
        className="card form form-inline"
        onSubmit={(e) => {
          e.preventDefault();
          const a = addr.trim();
          if (a === route.arg) setNonce((n) => n + 1);
          else go(`/wallet/${encodeURIComponent(a)}`);
        }}
      >
        <div className="field grow">
          <label htmlFor="wl-addr">Wallet public key</label>
          <input id="wl-addr" value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="Paste any Solana address (read-only)" spellCheck={false} />
        </div>
        <button className="btn btn-primary btn-lg" disabled={busy || !addr.trim()}>
          {busy ? 'Scanning…' : 'Scan wallet'}
        </button>
        <span className="or">or</span>
        <WalletMultiButton />
      </form>

      <div ref={out} className="result">
      {busy && (
        <Progress
          title="Scanning wallet…"
          tier={tier}
          typical="A wallet scan usually takes 30–60 seconds."
          steps={[
            { kind: 'solana-rpc', text: 'getTokenAccountsByOwner for the Token and Token-2022 programs' },
            { kind: 'coingecko', text: 'prices for every holding' },
            { kind: 'coingecko', text: 'full due diligence on the largest holdings (pools, holders, token info)' },
          ]}
        />
      )}
      {err && <ErrorBox error={err} onRetry={() => setNonce((n) => n + 1)} />}
      {r && (
        <>
          <VerdictHero
            verdict={r.worstVerdict}
            json={r}
            title={<Mono>{r.wallet}</Mono>}
            sub="Worst verdict among the scanned holdings"
            summary={
              <>
                {r.summary} SOL balance: {fmtNum(r.solBalance)} · {r.totals.tokenAccounts} token accounts · {r.totals.priced} priced by CoinGecko.
              </>
            }
          />
          <SourceLinks sources={r.sources} />
          <h3 className="group-title holdings-title">Holdings, riskiest first</h3>
          {r.holdings.length === 0 && <div className="card pad muted">No SPL or Token-2022 token accounts found for this address.</div>}
          <div className="holdings">
            {r.holdings.slice(0, 30).map((h) => (
              <HoldingRow key={h.mint} h={h} />
            ))}
            {r.holdings.length > 30 && <div className="muted pad">+ {r.holdings.length - 30} more low-value or unpriced tokens (likely dust/spam) not shown.</div>}
          </div>
          <Attribution tier={r.tier} />
        </>
      )}
      </div>
      {!r && !busy && !err && (
        <EmptyState title="No wallet scanned yet">
          <p className="muted">Paste any public address above, or try a large public wallet:</p>
          <div className="mini-list">
            <button type="button" className="mini-row" onClick={() => go(`/wallet/${DEMO_WALLET}`)}>
              <span className="try-go">Scan</span> <span className="mono">{DEMO_WALLET}</span>
            </button>
          </div>
        </EmptyState>
      )}
    </div>
  );
}

function HoldingRow({ h }: { h: WalletHolding }) {
  const [open, setOpen] = useState(false);
  const rep = h.report;
  return (
    <div className={`card holding ${rep ? `holding-${rep.verdict.toLowerCase()}` : 'holding-none'}`}>
      <button type="button" className="holding-row" onClick={() => rep && setOpen(!open)} disabled={!rep} aria-expanded={rep ? open : undefined}>
        <span className="h-verdict">{rep ? <VerdictBadge verdict={rep.verdict} size="sm" /> : <span className="pill pill-muted">NOT SCANNED</span>}</span>
        <span className="h-token">
          {rep?.token.imageUrl ? <img src={rep.token.imageUrl} alt="" /> : null}
          <b>{rep?.token.symbol ?? '—'}</b>
          <span className="mono muted h-mint">{h.mint}</span>
        </span>
        <span className="h-amt">
          <small>Amount</small>
          {fmtNum(h.uiAmount)}
        </span>
        <span className="h-val">
          <small>Value</small>
          {fmtUsd(h.valueUsd)}
        </span>
        <span className="h-sum">{rep ? rep.summary : h.note}</span>
        {rep && (
          <span className="h-caret" aria-hidden="true">
            {open ? '▴' : '▾'}
          </span>
        )}
      </button>
      {open && rep && (
        <div className="holding-body">
          <div className="grid">
            {rep.checks.map((c, i) => (
              <CheckCard key={i} c={c} />
            ))}
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(`/token/${h.mint}`)}>
            Open full due diligence →
          </button>
        </div>
      )}
    </div>
  );
}
