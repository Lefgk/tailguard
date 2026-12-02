import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider, WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom';
import { SolflareWalletAdapter } from '@solana/wallet-adapter-solflare';
import '@solana/wallet-adapter-react-ui/styles.css';
import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api } from './api';
import { PreflightPage } from './pages/Preflight';
import { ScoutPage } from './pages/Scout';
import { TokenPage } from './pages/Token';
import { WalletPage } from './pages/Wallet';
import { useRoute } from './router';
import './styles.css';
import type { DataTier } from './types';

const TABS = [
  { page: 'preflight', label: 'Swap preflight', hash: '#/preflight' },
  { page: 'token', label: 'Token check', hash: '#/token' },
  { page: 'wallet', label: 'Wallet scan', hash: '#/wallet' },
  { page: 'scout', label: 'Scout feed', hash: '#/scout' },
] as const;

function App() {
  const route = useRoute();
  const [tier, setTier] = useState<DataTier | null>(null);
  useEffect(() => {
    api.health().then((h) => setTier(h.tier)).catch(() => {});
  }, []);
  return (
    <div className="app">
      <header className="nav">
        <a className="brand" href="#/preflight">
          <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden>
            <path d="M16 2 4 7v8c0 7.5 5.1 13.6 12 15 6.9-1.4 12-7.5 12-15V7z" fill="#34d399" />
            <path d="m10.5 16.5 3.8 3.8 7.4-8" stroke="#06281d" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>TailGuard</span>
        </a>
        <nav className="tabs">
          {TABS.map((t) => (
            <a key={t.page} href={t.hash} className={`tab ${route.page === t.page ? 'tab-on' : ''}`}>
              {t.label}
            </a>
          ))}
        </nav>
        <div className="nav-right">
          {tier && (
            <span className={`tier tier-${tier.coingecko}`} title={`Solana RPC: ${tier.rpc}`}>
              {tier.coingecko === 'keyless' ? 'Keyless · GeckoTerminal' : tier.coingecko === 'pro' ? 'CoinGecko Pro API' : 'CoinGecko Demo API'}
            </span>
          )}
          <WalletMultiButton />
        </div>
      </header>
      <main>
        {route.page === 'preflight' && <PreflightPage route={route} />}
        {route.page === 'token' && <TokenPage route={route} />}
        {route.page === 'wallet' && <WalletPage route={route} />}
        {route.page === 'scout' && <ScoutPage />}
      </main>
      <footer className="foot">
        TailGuard is read-only: it builds and simulates transactions but never signs or sends them. Not financial advice. ·{' '}
        <a href="https://www.coingecko.com/en/api?utm_source=tailguard&utm_medium=referral" target="_blank" rel="noreferrer">
          Data provided by CoinGecko
        </a>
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
