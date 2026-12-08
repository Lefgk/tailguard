import { useEffect, useId, useRef, useState } from 'react';
import { api, PRESETS } from './api';
import type { TokenCandidate } from './types';
import { fmtUsd } from './ui';

const isMintLike = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s.trim());

/** Token input: preset chips, full mint paste, or search by symbol (CoinGecko onchain search, always shows full mint). */
export function TokenPicker({ label, value, onChange }: { label: string; value: string; onChange: (mint: string) => void }) {
  const preset = PRESETS.find((p) => p.mint === value);
  const [text, setText] = useState(preset ? preset.symbol : value);
  const [results, setResults] = useState<TokenCandidate[] | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const seq = useRef(0);
  const inputId = useId();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const p = PRESETS.find((x) => x.mint === value);
    setText(p ? p.symbol : value);
  }, [value]);

  function onType(t: string) {
    setText(t);
    // cancel any pending/in-flight search so a stale dropdown never reopens after a preset or mint is chosen
    window.clearTimeout(timer.current);
    const id = ++seq.current;
    setBusy(false);
    const p = PRESETS.find((x) => x.symbol.toLowerCase() === t.trim().toLowerCase());
    if (p) {
      onChange(p.mint);
      setResults(null);
      return;
    }
    if (isMintLike(t)) {
      onChange(t.trim());
      setResults(null);
      return;
    }
    // free text is passed through so a half-typed symbol is never silently replaced by the previous mint
    onChange(t);
    if (t.trim().length < 2) return setResults(null);
    timer.current = window.setTimeout(async () => {
      setBusy(true);
      try {
        const r = (await api.search(t.trim())).candidates;
        if (id === seq.current) setResults(r);
      } catch {
        if (id === seq.current) setResults([]);
      } finally {
        if (id === seq.current) setBusy(false);
      }
    }, 400);
  }

  return (
    <div className="field picker">
      <label htmlFor={inputId}>{label}</label>
      <input id={inputId} autoComplete="off" value={text} onChange={(e) => onType(e.target.value)} placeholder="Symbol (SOL, BONK…) or full mint address" spellCheck={false} />
      <div className="chips" role="group" aria-label={`${label}: quick picks`}>
        {PRESETS.map((p) => (
          <button key={p.symbol} type="button" className={`chip ${value === p.mint ? 'chip-on' : ''}`} aria-pressed={value === p.mint} onClick={() => onChange(p.mint)}>
            {p.symbol}
          </button>
        ))}
      </div>
      {value && !preset && isMintLike(value) && <div className="mint-echo mono">{value}</div>}
      {(busy || results) && (
        <div className="dropdown">
          {busy && <div className="muted dd-row">Searching CoinGecko…</div>}
          {results?.length === 0 && !busy && <div className="muted dd-row">No matches. Paste the full mint address.</div>}
          {results?.map((r) => (
            <button
              key={r.mint}
              type="button"
              className="dd-row"
              onClick={() => {
                seq.current++;
                onChange(r.mint);
                setText(r.mint);
                setResults(null);
              }}
            >
              <b>{r.symbol}</b> <span className="muted">{r.name}</span> <span className="dd-liq">{fmtUsd(r.reserveUsd)} liq.</span>
              <div className="mono dd-mint">{r.mint}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
