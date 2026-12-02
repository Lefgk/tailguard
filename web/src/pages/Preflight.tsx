import { useWallet } from '@solana/wallet-adapter-react';
import { useEffect, useRef, useState } from 'react';
import { api, PRESETS } from '../api';
import { go, type Route } from '../router';
import { TokenPicker } from '../TokenPicker';
import type { CheckResult, PreflightReport } from '../types';
import { Attribution, CheckGroups, ErrorBox, fmtNum, fmtUsd, Memo, Reasons, Spinner, VerdictHero } from '../ui';

const TRADE_IDS = ['price_gap', 'price_impact', 'simulation'];

export function PreflightPage({ route }: { route: Route }) {
  const { publicKey } = useWallet();
  const p = route.params;
  const [inMint, setIn] = useState(p.get('in') ?? PRESETS[0].mint);
  const [outMint, setOut] = useState(p.get('out') ?? PRESETS[2].mint);
  const [amount, setAmount] = useState(p.get('amount') ?? '1');
  const [wallet, setWallet] = useState(p.get('wallet') ?? '');
  const [slippage, setSlippage] = useState(p.get('slippage') ?? '50');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [report, setReport] = useState<PreflightReport | null>(null);
  const autoRan = useRef(false);

  useEffect(() => {
    if (publicKey && !wallet) setWallet(publicKey.toBase58());
  }, [publicKey]);

  async function run(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setErr(null);
    setReport(null);
    const resolve = (s: string) => PRESETS.find((x) => x.symbol === s.toUpperCase())?.mint ?? s;
    try {
      const r = await api.preflight({ inputMint: resolve(inMint), outputMint: resolve(outMint), amount, wallet: wallet.trim() || undefined, slippageBps: Number(slippage) || 50 });
      setReport(r);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (p.get('run') === '1' && !autoRan.current) {
      autoRan.current = true;
      run();
    }
  }, []);

  const groups = report
    ? [
        { title: 'Trade', checks: report.checks.filter((c) => TRADE_IDS.includes(c.id)) },
        { title: `You receive · ${report.tokens.out.symbol}`, checks: report.checks.filter((c) => !TRADE_IDS.includes(c.id) && c.subject === report.tokens.out.symbol) },
        { title: `You pay · ${report.tokens.in.symbol}`, checks: report.checks.filter((c) => !TRADE_IDS.includes(c.id) && c.subject === report.tokens.in.symbol && c.subject !== report.tokens.out.symbol) },
      ]
    : [];

  return (
    <div className="page">
      <div className="page-head">
        <h1>Swap preflight</h1>
        <p className="lead">Check a Solana swap before you (or your agent) sign it. TailGuard compares the live Jupiter quote with CoinGecko market data, reads the token mint on-chain, and can simulate the exact transaction for your wallet — without ever signing or sending it.</p>
      </div>
      <form className="card form" onSubmit={run}>
        <div className="form-row">
          <TokenPicker label="You pay" value={inMint} onChange={setIn} />
          <button
            type="button"
            className="swap-btn"
            title="Swap direction"
            onClick={() => {
              setIn(outMint);
              setOut(inMint);
            }}
          >
            ⇄
          </button>
          <TokenPicker label="You receive" value={outMint} onChange={setOut} />
        </div>
        <div className="form-row form-row-3">
          <div className="field">
            <label>Amount (of the token you pay)</label>
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
          </div>
          <div className="field grow">
            <label>Wallet public key (optional — enables simulation)</label>
            <input value={wallet} onChange={(e) => setWallet(e.target.value)} placeholder="Connect a wallet or paste any public address" spellCheck={false} />
          </div>
          <div className="field">
            <label>Slippage (bps)</label>
            <input value={slippage} onChange={(e) => setSlippage(e.target.value)} inputMode="numeric" />
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Checking…' : 'Run preflight'}
          </button>
          <span className="muted">Read-only. TailGuard never asks for a signature.</span>
        </div>
      </form>

      {busy && <Spinner label="Fetching Jupiter quote, CoinGecko prices, pools & token info, on-chain mint data…" />}
      {err && <ErrorBox error={err} />}
      {report && (
        <>
          <VerdictHero
            verdict={report.verdict}
            json={report}
            summary={report.summary}
            title={
              <>
                {fmtNum(report.trade.inUi)} {report.tokens.in.symbol} <span className="muted">({fmtUsd(report.trade.tradeUsd)})</span> → {fmtNum(report.trade.outUi)} {report.tokens.out.symbol}
              </>
            }
          >
            {report.quote && (
              <a className="btn btn-ghost" href={report.quote.url} target="_blank" rel="noreferrer">
                Jupiter quote ↗
              </a>
            )}
          </VerdictHero>
          <Reasons reasons={report.reasons} />
          {report.simulation && <SimulationPanel c={report.simulation} />}
          <CheckGroups groups={groups} />
          <div className="row-links">
            <button className="btn btn-ghost btn-sm" onClick={() => go(`/token/${report.tokens.out.mint}`)}>
              Full due diligence on {report.tokens.out.symbol} →
            </button>
          </div>
          <Memo text={report.memo} />
          <Attribution tier={report.tier} />
        </>
      )}
    </div>
  );
}

function SimulationPanel({ c }: { c: CheckResult }) {
  const v = c.value ?? {};
  return (
    <div className={`card sim sim-${c.status}`}>
      <div className="sim-head">
        <h3>Transaction simulation</h3>
        <span className={`pill pill-${c.status}`}>{v.success ? 'SUCCEEDS' : c.status === 'unknown' ? 'UNKNOWN' : 'FAILS'}</span>
        <span className="muted">simulateTransaction · sigVerify:false · replaceRecentBlockhash:true · never signed or sent</span>
      </div>
      <div className="sim-body">
        <div>
          <div className="kv">
            <span>Compute units</span>
            <b>{v.unitsConsumed?.toLocaleString('en-US') ?? '—'}</b>
          </div>
          {(v.deltas ?? []).map((d: any) => (
            <div className="kv" key={d.mint}>
              <span>{d.label} balance change</span>
              <b className={d.delta > 0 ? 'pos' : d.delta < 0 ? 'neg' : ''}>{d.delta == null ? '—' : `${d.delta > 0 ? '+' : ''}${fmtNum(d.delta)}`}</b>
            </div>
          ))}
          {v.reason && (
            <div className="kv">
              <span>Error</span>
              <b className="neg">{v.reason}</b>
            </div>
          )}
        </div>
        {v.logsTail?.length > 0 && <pre className="logs">{v.logsTail.join('\n')}</pre>}
      </div>
    </div>
  );
}
