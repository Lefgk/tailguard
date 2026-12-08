# TailGuard

**A grounded pre-trade guardrail for long-tail Solana tokens: ALLOW / WARN / BLOCK, and every number links to its source.**

TailGuard is a guardrail that humans and AI agents call before they buy a long-tail Solana token. It runs ten checks (quote fairness, price impact, liquidity, mint/freeze authority, Token-2022 extensions, holder concentration, pool age, GeckoTerminal score, honeypot flag, transaction simulation) and returns a deterministic ALLOW / WARN / BLOCK verdict. Every value in the memo links to the exact CoinGecko endpoint, Solana RPC call or Jupiter quote it came from; a failed source reads `unknown (source unavailable)`, and an unknown critical check can never be ALLOW. It holds no keys and never signs or sends anything.

![Swap preflight: SOL → BONK, ALLOW, every number linked](docs/screenshots/1-swap-preflight.png)

## Try it in 60 seconds

**Live demo:** https://tailguard-one.vercel.app (production; redeploy pending). Or run it locally with zero keys: `pnpm install && pnpm dev` → http://127.0.0.1:5173.

1. **Swap preflight**: SOL → BONK, 1 SOL → **ALLOW**. Click any number to open its source.
2. **Scout feed** → *Run a scan now*: CoinGecko new + trending pools, ranked by verdict.
3. **Token check** on a fresh pool's mint from that feed → **BLOCK** (thin liquidity, quote far from market).

Real, unedited outputs (SOL → BONK ALLOW, SOL → USDC ALLOW, fresh CHEEMS pool BLOCK): [`docs/sample-runs.md`](docs/sample-runs.md).

## Surfaces

| Surface | Run | What it does |
|---|---|---|
| MCP server | `pnpm mcp` | 4 read-only tools for Claude Code, Cursor, any MCP client: `preflight_swap`, `token_due_diligence`, `scan_new_pools`, `wallet_risk_scan` |
| CLI | `pnpm preflight <in> <out> <amount> [wallet]` | Verdict + memo; exits 1 on BLOCK; `--json`, `--slippage <bps>`, `--policy <file>` |
| Autonomous scout | `pnpm scout --once` / `--interval 10` | Screens new + trending pools into ranked briefs ([`briefs/`](briefs/)) |
| Web console | `pnpm dev` | Swap preflight, token check, wallet risk scan, scout feed |

Add the MCP server to Claude Code:

```bash
claude mcp add tailguard -- npx tsx /absolute/path/to/tailguard/src/mcp/server.ts
```

Other clients: `{"mcpServers":{"tailguard":{"command":"npx","args":["tsx","/absolute/path/to/tailguard/src/mcp/server.ts"]}}}`.

## Checks

| Check | Warn | Block | Source |
|---|---|---|---|
| Quote vs market price | gap > 2% | gap > 5% | Jupiter quote vs CoinGecko token prices |
| Price impact | > 1% | > 5% | Jupiter quote |
| Liquidity | total < $50K, trade > 2% of deepest pool | total < $5K, trade > 10% | CoinGecko token pools |
| Mint & freeze authority | mint active, CoinGecko mismatch | freeze active | `getAccountInfo` + CoinGecko token info |
| Token-2022 extensions | transfer hook, fee ≥ 1 bps, pausable | permanent delegate, non-transferable, default-frozen, fee ≥ 5% | `getAccountInfo` |
| Holder concentration | top 10 > 50% | top 10 > 80% | CoinGecko top holders (paid) → token info → on-chain accounts |
| Token / pool age | < 24 h | — | CoinGecko token pools |
| GeckoTerminal score / honeypot | score < 40 | honeypot = yes | CoinGecko token info |
| Transaction simulation | — | fails | Jupiter unsigned swap tx → `simulateTransaction` |

Thresholds live in [`policy.default.json`](policy.default.json). Trusted issuers (USDC, USDT, PYUSD, wSOL) pass the authority checks with a note.

## How CoinGecko API is used

| Endpoint | Feeds |
|---|---|
| `/onchain/simple/networks/solana/token_price/{addresses}` | Quote-vs-market check, trade USD value, wallet holdings value |
| `/onchain/networks/solana/tokens/{address}/info` | Authority cross-check, holders, GT score, honeypot flag |
| `/onchain/networks/solana/tokens/{address}/pools` | Liquidity, trade share of deepest pool, pool age |
| `/onchain/networks/solana/new_pools` | Scout feed |
| `/onchain/networks/solana/trending_pools` | Scout feed |
| `/onchain/search/pools` | Token picker |
| `/onchain/networks/solana/tokens/{address}/top_holders` *(paid)* | Labelled holder concentration |
| `/onchain/pools/megafilter` *(paid)* | Scout pre-filter: newest pools above a liquidity floor |
| `/simple/price` | SOL/USD sanity check in `pnpm smoke` |

Tiers: **pro** (`pro-api.coingecko.com`), **demo** (`api.coingecko.com`) or **keyless** GeckoTerminal by CoinGecko (`api.geckoterminal.com/api/v2`, ~10 calls/min, so a full report takes 20–60 s). A paid key adds `top_holders` and `megafilter`. The active tier is shown in every memo; responses are cached, de-duplicated and rate-limited with backoff on 429.

## How Solana is used

- `getAccountInfo` (jsonParsed): mint/freeze authority, supply, decimals, Token-2022 extensions.
- `getProgramAccounts` (memcmp on mint): on-chain holder fallback when CoinGecko has no holder data yet; pool vaults and bonding curves are separated from wallets.
- `getTokenAccountsByOwner`, `getBalance`, `getMultipleAccounts`: wallet risk scan and pre-swap balances.
- `simulateTransaction` (`sigVerify:false`, `replaceRecentBlockhash:true`) on the exact unsigned Jupiter swap tx: pass/fail, compute units, balance changes.

Read-only: TailGuard never signs, sends or broadcasts.

## Screenshots

| | |
|---|---|
| ![Swap preflight](docs/screenshots/1-swap-preflight.png)<br/>Swap preflight: verdict + linked memo | ![Token due diligence](docs/screenshots/2-token-due-diligence.png)<br/>Token check: authorities, extensions, holders |
| ![Wallet risk scan](docs/screenshots/3-wallet-risk-scan.png)<br/>Wallet risk scan: riskiest holdings first | ![Scout feed](docs/screenshots/4-scout-feed.png)<br/>Scout feed: new + trending pools by verdict |

## Setup

```bash
pnpm install
pnpm preflight SOL BONK 1          # live verdict + memo in the terminal
pnpm dev                           # API 127.0.0.1:8787 + console 127.0.0.1:5173
```

Node 22 and pnpm. No keys needed. Optional `.env` (copy [`.env.example`](.env.example)):

- `COINGECKO_API_KEY` + `COINGECKO_API_TIER=pro|demo`: higher limits; `pro` unlocks `top_holders` and `megafilter`.
- `SOLANA_RPC_URL`: your own RPC (public mainnet rate-limits holder lookups).
- `JUPITER_API_URL` + `JUPITER_API_KEY`: keyed Jupiter instead of keyless lite-api.
- `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID`: scout posts briefs to Telegram.

Other commands: `pnpm diligence <mint>`, `pnpm wallet <address>`, `pnpm test` (fixtures recorded from live keyless responses), `pnpm smoke` / `pnpm mcp:smoke` (live end-to-end), `pnpm typecheck`, `pnpm build`.

## Deploy (Vercel)

- **Prebuilt:** `pnpm vercel:build` then `vercel deploy --prebuilt --prod` (static Vite app + one Node function for the Hono API).
- **Git build:** `vercel.json` serves `dist/web` at `/`, bundles the Hono API into `api/index.js`, and rewrites `/api/*` to it.

Set `COINGECKO_API_KEY`, `COINGECKO_API_TIER` and `SOLANA_RPC_URL` as Vercel env vars; keys stay server-side. On Vercel the scout returns briefs without writing files.

## Attribution

Data provided by [CoinGecko](https://www.coingecko.com/en/api). On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com). Quotes by Jupiter. Not affiliated with CoinGecko. Not financial advice.

Built from scratch during Long Tail (from 1 Dec 2026).

## License

[MIT](LICENSE)
