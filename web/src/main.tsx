import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider, WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom';
import { SolflareWalletAdapter } from '@solana/wallet-adapter-solflare';
import '@solana/wallet-adapter-react-ui/styles.css';
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import { Intro } from './Intro';
import { PreflightPage } from './pages/Preflight';
import { ScoutPage } from './pages/Scout';
import { TokenPage } from './pages/Token';
import { WalletPage } from './pages/Wallet';
import { useRoute } from './router';
import './styles.css';
import type { DataTier, ScoutBrief } from './types';

const TABS = [
  { page: 'preflight', label: 'Swap preflight', hash: '#/preflight' },
  { page: 'token', label: 'Token check', hash: '#/token' },
  { page: 'wallet', label: 'Wallet scan', hash: '#/wallet' },
  { page: 'scout', label: 'Scout feed', hash: '#/scout' },
] as const;

function App() {
  const route = useRoute();
  const [tier, setTier] = useState<DataTier | null>(null);
  const [brief, setBrief] = useState<ScoutBrief | null>(null);
  const [kick, setKick] = useState(0); // re-run an example whose hash is already in the address bar
  useEffect(() => {
    api.health().then((h) => setTier(h.tier)).catch(() => {});
    api.scoutLatest().then(setBrief).catch(() => {});
  }, []);
  const bare = !route.arg && route.params.toString() === '';
  const tierLabel = tier ? (tier.coingecko === 'keyless' ? 'Keyless · GeckoTerminal' : tier.coingecko === 'pro' ? 'CoinGecko Pro API' : 'CoinGecko Demo API') : null;
  return (
    <div className="app">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="nav">
        <a className="brand" href="#/preflight" aria-label="TailGuard home">
          <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
            <path d="M16 2 4 7v8c0 7.5 5.1 13.6 12 15 6.9-1.4 12-7.5 12-15V7z" fill="#34d399" />
            <path d="m10.5 16.5 3.8 3.8 7.4-8" stroke="#06281d" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="brand-text">
            <span className="brand-name">TailGuard</span>
            <span className="brand-tag">Pre-trade guardrail · Solana long tail</span>
          </span>
        </a>
        <nav className="tabs" aria-label="Sections">
          {TABS.map((t) => (
            <a key={t.page} href={t.hash} className={`tab ${route.page === t.page ? 'tab-on' : ''}`} aria-current={route.page === t.page ? 'page' : undefined}>
              {t.label}
            </a>
          ))}
        </nav>
        <div className="nav-right">
          <span className="readonly" title="TailGuard builds and simulates transactions but never signs or sends them">
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
              <path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2h.5A1.5 1.5 0 0 1 13.5 8.5v5A1.5 1.5 0 0 1 12 15H4a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 4 7zm1.6 0h3.8V5a1.9 1.9 0 0 0-3.8 0z" fill="currentColor" />
            </svg>
            Read-only
          </span>
          {tier && (
            <span className={`tier tier-${tier.coingecko}`} title={`CoinGecko data tier: ${tier.label} · Solana RPC: ${tier.rpc}`}>
              {tierLabel}
            </span>
          )}
          <WalletMultiButton />
        </div>
      </header>
      <main id="main">
        <Intro
          brief={brief}
          compact={!bare || route.page === 'scout'}
          onPick={(href) => {
            if (window.location.hash === href) setKick((k) => k + 1);
            window.scrollTo({ top: 0 });
          }}
        />
        {route.page === 'preflight' && <PreflightPage key={`${route.params.toString()}#${kick}`} route={route} tier={tier} />}
        {route.page === 'token' && <TokenPage route={route} tier={tier} />}
        {route.page === 'wallet' && <WalletPage route={route} tier={tier} />}
        {route.page === 'scout' && <ScoutPage tier={tier} />}
      </main>
      <footer className="foot">
        <span>
          <b>Read-only.</b> TailGuard builds and simulates transactions but never signs or sends them. Not financial advice.
        </span>
        <span>
          <a href="https://www.coingecko.com/en/api?utm_source=tailguard&utm_medium=referral" target="_blank" rel="noreferrer">
            Data provided by CoinGecko
          </a>{' '}
          · On-chain data by{' '}
          <a href="https://www.geckoterminal.com/?utm_source=tailguard&utm_medium=referral" target="_blank" rel="noreferrer">
            GeckoTerminal
          </a>{' '}
          · Quotes by Jupiter · Chain state from Solana RPC
        </span>
      </footer>
    </div>
  );
}

function Root() {
  const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter()], []);
  return (
    <ConnectionProvider endpoint="https://api.mainnet-beta.solana.com">
      <WalletProvider wallets={wallets} autoConnect={false}>
        <WalletModalProvider>
          <App />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
