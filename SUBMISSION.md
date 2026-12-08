# TailGuard — Long Tail hackathon submission

**Title:** TailGuard — a grounded pre-trade guardrail agent for long-tail Solana tokens

**One-liner:** ALLOW / WARN / BLOCK before any Solana swap, where every number links to its CoinGecko, RPC or Jupiter source.

**Track:** AI Agents with CoinGecko Data

**Live demo:** https://tailguard-one.vercel.app (also runs locally with zero keys: `pnpm install && pnpm dev`)

## Description

Thousands of long-tail Solana tokens launch every day, and AI trading agents are starting to buy them. Agents hallucinate numbers. TailGuard is a guardrail they (and humans) call before a swap. It returns a deterministic ALLOW / WARN / BLOCK verdict plus a memo in which every value is a link to the exact CoinGecko endpoint, Solana RPC call or Jupiter quote it came from. No source means "unknown (source unavailable)", and an unknown critical check is never allowed through.

It runs ten checks: quote vs CoinGecko market price, price impact, pool liquidity and trade share, on-chain mint/freeze authority cross-checked against CoinGecko, risky Token-2022 extensions, holder concentration (CoinGecko first, on-chain fallback for brand-new tokens), pool age, GeckoTerminal score, honeypot flag, and a simulation of the exact unsigned swap transaction. Thresholds are a JSON policy.

TailGuard ships four ways: an MCP server (preflight_swap, token_due_diligence, scan_new_pools, wallet_risk_scan) for Claude/Cursor agents, a CLI that exits 1 on BLOCK, an autonomous scout that screens CoinGecko new and trending pools into dated briefs, and a web console. It never holds keys, never signs, never sends.

## CoinGecko API usage

On-chain token price, token info, token pools, new_pools, trending_pools and search/pools on every tier (pro, demo or keyless GeckoTerminal). With a paid key it adds top_holders and the pools megafilter. Full endpoint → check table in the [README](README.md#how-coingecko-api-is-used).

## Solana usage

`getAccountInfo` jsonParsed (authorities, Token-2022 extensions), `getProgramAccounts` (on-chain holder distribution), `getTokenAccountsByOwner` / `getBalance` / `getMultipleAccounts` (wallet scan, balance deltas), and `simulateTransaction` with `sigVerify:false` on the exact Jupiter swap transaction. Read-only; no transactions are ever sent.

## 3-minute demo script

- **0:00–0:20** Problem: fresh Solana tokens plus AI agents that invent numbers. TailGuard = grounded guardrail.
- **0:20–0:55** Web console, Swap preflight SOL → BONK, 1 SOL, with a public wallet → ALLOW. Click a number to open the CoinGecko URL; show the simulation balance changes.
- **0:55–1:35** Scout feed → *Run a scan now* (CoinGecko new + trending pools) → a fresh pool scores BLOCK: thin liquidity, 28% price impact.
- **1:35–2:05** Token check on that mint: on-chain holder fallback (CoinGecko has no holder data yet), Token-2022 extensions, authority cross-check. *Copy as JSON*.
- **2:05–2:30** Wallet scan of a large public wallet: riskiest holdings first.
- **2:30–2:50** Claude Code with the TailGuard MCP server: "Should I buy 1 SOL of <mint>?" → the agent calls `preflight_swap` and quotes the linked memo.
- **2:50–3:00** Keyless by default, paid tier unlocks top_holders and megafilter. Never signs. Repo link.

## Checklist

- [x] Built from scratch during Long Tail (from 1 Dec 2026)
- [x] Uses CoinGecko API (on-chain endpoints; tier shown in every memo)
- [x] "Data provided by CoinGecko" attribution on every view with CoinGecko data
- [x] Solana mainnet data (RPC reads + simulation only)
- [x] README, quickstart, screenshots, MIT license
- [x] Make https://github.com/Lefgk/tailguard public (public since 2 Dec 2026)
- [ ] Record the 3-min demo video — link: ________
- [ ] Post on X tagging @coingecko_api and @superteam from `@<your X handle>`
- [ ] Submit on Superteam Earn before 15 Dec 2026 23:59 UTC
