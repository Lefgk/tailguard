# TailGuard

**A grounded pre-trade guardrail agent for long-tail Solana tokens: ALLOW / WARN / BLOCK, and every number links to its source.**

![Swap preflight](docs/screenshots/1-swap-preflight.png)

**Live demo:** https://tailguard-one.vercel.app (keyless tier, so a full token report can take up to ~60 s)

## The problem

Long-tail Solana tokens launch by the thousand every day. Before a human or an AI agent buys one, it needs to know: is the quote fair, is there real liquidity, can the issuer still mint or freeze, who holds the supply, and will the transaction even succeed? Today that means six tabs and guesswork. LLM agents make it worse: they will happily invent a number.

TailGuard answers in one call with a deterministic verdict. Every value in the memo is a link to the exact CoinGecko endpoint, Solana RPC call or Jupiter quote it came from. If a source fails, the value is `unknown (source unavailable)`, and an unknown on a critical check can never produce ALLOW.

## How it works

```mermaid
flowchart LR
  subgraph Surfaces
    MCP[MCP server<br/>4 tools]
    CLI[CLI<br/>pnpm preflight]
    WEB[Web console<br/>Vite + React]
    SCOUT[Autonomous scout<br/>pnpm scout]
  end
  subgraph Sources
    CG[CoinGecko on-chain API<br/>pro / demo / keyless GeckoTerminal]
    RPC[Solana RPC<br/>mint, holders, simulateTransaction]
    JUP[Jupiter<br/>quote + unsigned swap tx]
  end
  Surfaces --> CORE[TailGuard core]
  CORE --> CG & RPC & JUP
  CORE --> CHECKS[10 grounded checks<br/>each: status, value, threshold, sources]
  CHECKS --> POLICY[policy.default.json]
  POLICY --> V{ALLOW / WARN / BLOCK}
  V --> MEMO[Memo: every number linked]
```

| Check | Warn | Block | Source |
|---|---|---|---|
| Quote vs market price | gap > 2% | gap > 5% | Jupiter quote vs CoinGecko token prices |
| Price impact | > 1% | > 5% | Jupiter quote |
| Liquidity | total < $50K, trade > 2% of deepest pool | total < $5K, trade > 10% | CoinGecko token pools |
| Mint & freeze authority | mint active, CoinGecko mismatch | freeze active | `getAccountInfo` jsonParsed + CoinGecko token info |
| Token-2022 extensions | transfer hook, fee ≥ 1 bps, pausable | permanent delegate, non-transferable, default-frozen, fee ≥ 5% | `getAccountInfo` jsonParsed |
| Holder concentration | top 10 > 50% | top 10 > 80% | CoinGecko top holders (paid) → token info → on-chain token accounts |
| Token / pool age | < 24 h | — | CoinGecko token pools |
| GeckoTerminal score / honeypot | score < 40 | honeypot = yes | CoinGecko token info |
| Transaction simulation | — | fails | Jupiter unsigned swap tx → `simulateTransaction` |

Thresholds live in [`policy.default.json`](policy.default.json); pass your own with `--policy`. Trusted issuers (USDC, USDT, PYUSD, wSOL) pass the authority checks with a note.

## Quickstart (zero keys)

```bash
pnpm install
pnpm preflight SOL BONK 1          # live verdict + memo
pnpm dev                           # web console → http://127.0.0.1:5173
```

Node 22 and pnpm required. With no key, TailGuard uses the keyless GeckoTerminal API (by CoinGecko, ~10 calls/min, so a full report takes 20–60 s) and public Solana RPC. Optional `.env` (see [`.env.example`](.env.example)):

- `COINGECKO_API_KEY` + `COINGECKO_API_TIER=pro|demo` — faster limits; `pro` also unlocks `top_holders` and `megafilter`.
- `SOLANA_RPC_URL` — your own RPC (public mainnet rate-limits holder lookups).
- `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` — scout posts briefs to Telegram.

## How CoinGecko API is used

| Endpoint | Used for |
|---|---|
| `GET /onchain/simple/networks/solana/token_price/{addresses}` | Market price for the quote-gap check, trade USD value, wallet holdings value |
| `GET /onchain/networks/solana/tokens/{address}/info` | Mint/freeze authority cross-check, holder distribution, GT score, honeypot flag, name/image |
| `GET /onchain/networks/solana/tokens/{address}/pools` | Liquidity (reserve_in_usd), trade share of deepest pool, token/pool age |
| `GET /onchain/networks/solana/new_pools` | Scout feed + "fresh token" demo |
| `GET /onchain/networks/solana/trending_pools` | Scout feed |
| `GET /onchain/search/pools` | Token picker search in the web console |
| `GET /onchain/networks/solana/tokens/{address}/top_holders` *(paid)* | Holder concentration with labels |
| `GET /onchain/pools/megafilter` *(paid)* | Scout pre-filter: newest Solana pools above a liquidity floor |
| `GET /simple/price` | SOL/USD sanity check in `pnpm smoke` |

The client picks `pro-api.coingecko.com` or `api.coingecko.com` with the matching key header, or keyless `api.geckoterminal.com/api/v2`. The tier in use is shown in every memo and in the console header. Responses are cached, de-duplicated and rate-limited, with backoff on 429.

## How Solana is used

- `getAccountInfo` (jsonParsed) — mint/freeze authority, supply, decimals, Token-2022 extensions.
- `getProgramAccounts` (memcmp on mint, dataSlice) — holder fallback when CoinGecko has no holder data yet; off-curve owners (pool vaults, bonding curves) are separated from wallets.
- `getTokenAccountsByOwner`, `getBalance`, `getMultipleAccounts` — wallet risk scan and pre-swap balances.
- `simulateTransaction` (`sigVerify:false`, `replaceRecentBlockhash:true`, post-state `accounts`) on the exact unsigned Jupiter swap transaction, giving pass/fail, compute units and SOL/token balance changes.

TailGuard holds no keys. It never signs, sends or broadcasts anything.

## MCP server (Claude Code, Cursor, any MCP client)

Tools: `preflight_swap`, `token_due_diligence`, `scan_new_pools`, `wallet_risk_scan`. All are read-only and return the memo plus JSON.

```bash
claude mcp add tailguard -- npx tsx /absolute/path/to/tailguard/src/mcp/server.ts
```

```json
{
  "mcpServers": {
    "tailguard": {
      "command": "npx",
      "args": ["tsx", "/absolute/path/to/tailguard/src/mcp/server.ts"]
    }
  }
}
```

`pnpm mcp:smoke` spawns the server over stdio and calls all four tools.

## Autonomous scout

```bash
pnpm scout --once                  # one pass → briefs/<timestamp>.md + .json
pnpm scout --interval 10           # loop every 10 min (Ctrl-C to stop)
```

Each pass pulls `new_pools` + `trending_pools` (+ `megafilter` on pro), drops pools under the liquidity floor, runs every token check plus a 0.25 SOL probe quote, and writes a ranked brief. Example: [`briefs/`](briefs/).

## Judge demo (3 minutes, no keys)

1. `pnpm install && pnpm dev`, open http://127.0.0.1:5173.
2. **Swap preflight**: SOL → BONK, 1 SOL → ALLOW. Click any number to open its source. Paste a public wallet to add simulation.
3. **Scout feed** → *Run a scan now* → open a BLOCK row (fresh pool, thin liquidity, high price impact).
4. **Token check** on that mint: the on-chain holder fallback, Token-2022 extensions and authority cross-check.
5. **Wallet scan**: paste `9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM` (a large public wallet) and see the riskiest holdings first.
6. Terminal: `pnpm preflight SOL <fresh mint> 1` → exit code 1 on BLOCK, ready for scripts and agents.

Real unedited outputs: [`docs/sample-runs.md`](docs/sample-runs.md).

## Screenshots

| | |
|---|---|
| ![Swap preflight](docs/screenshots/1-swap-preflight.png) | ![Token due diligence](docs/screenshots/2-token-due-diligence.png) |
| ![Wallet risk scan](docs/screenshots/3-wallet-risk-scan.png) | ![Scout feed](docs/screenshots/4-scout-feed.png) |

## Commands

| Command | What |
|---|---|
| `pnpm dev` | API (127.0.0.1:8787) + web console (127.0.0.1:5173) |
| `pnpm preflight <in> <out> <amount> [wallet]` | CLI verdict; `--json`, `--slippage <bps>`, `--policy <file>` |
| `pnpm diligence <mint>` / `pnpm wallet <address>` | Token due diligence / wallet risk scan |
| `pnpm mcp` | MCP stdio server |
| `pnpm scout [--once]` | Autonomous scout |
| `pnpm test` | Unit tests on fixtures recorded from live keyless responses (`pnpm record-fixtures` refreshes them) |
| `pnpm smoke` / `pnpm mcp:smoke` | Live end-to-end checks |
| `pnpm typecheck` / `pnpm build` | Types / production web build |

## Deploy (Vercel)

The console and API deploy as a prebuilt Vercel bundle (Build Output API): the Vite app is static and the Hono API runs as one Node function.

```bash
pnpm vercel:build                       # writes .vercel/output (static + functions/api.func)
vercel deploy --prebuilt --prod         # needs a linked Vercel project
```

`vercel.json` makes Vercel's own git builds match that layout: `outputDirectory: dist/web` (so the console is served at `/`, not `/web/`), a build step that bundles the Hono API into the single ESM function `api/index.js` (Node's ESM loader on Vercel cannot resolve the extensionless relative imports in `src/`), and rewrites `/api/*` to that function. Before this, a git push to `main` produced a deployment where `/` and `/api/*` returned 404.

Keys stay server-side: set `COINGECKO_API_KEY`, `COINGECKO_API_TIER` and `SOLANA_RPC_URL` as Vercel environment variables, then redeploy. Nothing is bundled into the client. On Vercel the scout returns briefs without writing them (read-only filesystem).

## Attribution

Data provided by [CoinGecko](https://www.coingecko.com/en/api). On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com). Quotes by Jupiter. TailGuard is not affiliated with CoinGecko. Not financial advice.

Built from scratch during Long Tail (from 1 Dec 2026).

## License

[MIT](LICENSE)
