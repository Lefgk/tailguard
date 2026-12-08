import { useWallet } from '@solana/wallet-adapter-react';
import { useEffect, useRef, useState } from 'react';
import { api, PRESETS } from '../api';
import { go, type Route } from '../router';
import { TokenPicker } from '../TokenPicker';
import type { CheckResult, DataTier, PreflightReport } from '../types';
import { Attribution, CheckGroups, ErrorBox, fmtNum, fmtUsd, Memo, PageHead, Progress, Reasons, SourceLegend, VerdictHero, type ProgressStep } from '../ui';

const TRADE_IDS = ['price_gap', 'price_impact', 'simulation'];

export function PreflightPage({ route, tier }: { route: Route; tier: DataTier | null }) {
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
  const out = useRef<HTMLDivElement>(null);

  // bring the progress card, then the verdict, into view (the form is tall on a phone)
  useEffect(() => {
    if (busy || report || err) out.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [busy, report, err]);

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
      const r = await api.preflight({ inputMint: resolve(inMint), outputMint: resolve(outMint), amount, wallet: wallet.trim() || undefined, slippageBps: slippage.trim() || undefined });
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

  const steps: ProgressStep[] = [
    { kind: 'jupiter', text: 'live swap quote for this exact amount' },
    { kind: 'coingecko', text: 'token prices, pools and liquidity, token info (holders, trust score)' },
    { kind: 'solana-rpc', text: 'mint account: mint and freeze authority, Token-2022 extensions' },
    ...(wallet.trim() ? [{ kind: 'solana-rpc' as const, text: 'simulateTransaction for your wallet (never signed or sent)' }] : []),
  ];

  return (
    <div className="page">
      <PageHead title="Swap preflight">
        Check a Solana swap before you (or your agent) sign it. TailGuard compares the live Jupiter quote with CoinGecko market data, reads the token mint on-chain, and can simulate the exact transaction for your wallet — without ever signing or sending it.
      </PageHead>
      <form className="card form" onSubmit={run}>
        <div className="form-row form-pair">
          <TokenPicker label="You pay" value={inMint} onChange={setIn} />
          <button
            type="button"
            className="swap-btn"
            title="Swap direction"
            aria-label="Swap the pay and receive tokens"
            onClick={() => {
              setIn(outMint);
              setOut(inMint);
            }}
          >
            <span aria-hidden="true">⇄</span>
          </button>
          <TokenPicker label="You receive" value={outMint} onChange={setOut} />
        </div>
        <div className="form-row form-row-3">
          <div className="field">
            <label htmlFor="pf-amount">Amount you pay</label>
            <input id="pf-amount" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
          </div>
          <div className="field grow">
            <label htmlFor="pf-wallet">Wallet public key (optional, enables simulation)</label>
            <input id="pf-wallet" value={wallet} onChange={(e) => setWallet(e.target.value)} placeholder="Connect a wallet or paste any public address" spellCheck={false} />
          </div>
          <div className="field">
            <label htmlFor="pf-slip">Slippage (bps)</label>
            <input id="pf-slip" value={slippage} onChange={(e) => setSlippage(e.target.value)} inputMode="numeric" />
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? 'Checking…' : 'Run preflight'}
          </button>
          <span className="muted">Read-only. TailGuard never asks for a signature.</span>
        </div>
      </form>

      <div ref={out} className="result">
        {busy && <Progress title="Running preflight…" steps={steps} tier={tier} typical="Well-known tokens take a few seconds; a fresh-pool token can take up to a minute." />}
        {err && <ErrorBox error={err} onRetry={() => run()} />}
        {report && (
          <>
            <VerdictHero
              verdict={report.verdict}
              json={report}
              summary={report.summary}
              checks={report.checks}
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
            <SourceLegend />
            {report.simulation && <SimulationPanel c={report.simulation} />}
            <CheckGroups groups={groups} />
            <div className="row-links">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(`/token/${report.tokens.out.mint}`)}>
                Full due diligence on {report.tokens.out.symbol} →
              </button>
            </div>
            <Memo text={report.memo} />
            <Attribution tier={report.tier} />
          </>
        )}
      </div>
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
