# Sample runs (live, unedited)

Recorded 2026-12-02T03:53:41.860Z with `pnpm preflight` · data tier: GeckoTerminal public API by CoinGecko (keyless) · Solana RPC: api.mainnet-beta.solana.com.
The fresh token was taken from the live feed [https://api.geckoterminal.com/api/v2/networks/solana/new_pools?include=base_token,quote_token&page=1](https://api.geckoterminal.com/api/v2/networks/solana/new_pools?include=base_token,quote_token&page=1). Exit code 1 = BLOCK.

## SOL → BONK, 1 SOL → **ALLOW**

```text
$ pnpm preflight SOL BONK 1   # exit 0
TailGuard preflight · data: GeckoTerminal public API by CoinGecko (keyless) · RPC: api.mainnet-beta.solana.com

 ALLOW   ALLOW: all checks passed under the active policy.

  PASS             Quote vs market price (SOL→Bonk): -0.46%
         The quote is within 0.46% of CoinGecko market prices ($72.21 in → $72.55 out).
         threshold: warn > 2%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn
         ↳ CoinGecko onchain · token price (USD): https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263
  PASS             Price impact: 0.00%
         This trade moves the price by 0.00% along a 1-hop route (Scorch).
         threshold: warn > 1%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn
  PASS             Liquidity (Bonk): $786.8K total · trade = 0.03% of deepest pool
         20 pools hold $786.8K in total; the deepest (Bonk / USDC on meteora) holds $241.6K. Your trade is 0.03% of that pool.
         threshold: total: warn < $50.0K, block < $5.0K; trade/deepest pool: warn > 2%, block > 10%
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/pools?include=base_token,quote_token
  PASS             Mint & freeze authority (Bonk): mint: revoked · freeze: revoked
         Both mint and freeze authority are revoked on-chain. CoinGecko token info agrees.
         threshold: mint authority → warn, freeze authority → block, CoinGecko mismatch → warn
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info
  PASS             Token-2022 extensions (Bonk): classic SPL Token (no extensions)
         Classic SPL Token program — no Token-2022 extensions possible.
         threshold: permanentDelegate → block, transferHook → warn, fee: warn ≥ 1 bps, block ≥ 500 bps
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263
  PASS             Holder concentration (Bonk): top 10 hold 40.6% · 1,020,936 holders
         The 10 largest holders own 40.6% of supply across 1,020,936 holders.
         threshold: top-10 share: warn > 50%, block > 80%
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info
  PASS             Token / pool age (Bonk): first pool 1246 days old
         The oldest of its top pools on CoinGecko was created 1246 days ago (Bonk / SOL).
         threshold: warn < 24 h
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/pools?include=base_token,quote_token
  PASS             GeckoTerminal trust score (Bonk): 61.9 / 100
         GT score 61.9/100 (pool, transactions, creation, info and holders).
         threshold: warn < 40 (0–100)
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info
  UNKNOWN          Honeypot flag (Bonk): unknown
         CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test.
         threshold: flagged → block
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info
  PASS             Liquidity (SOL): $7.57B total · trade = <0.01% of deepest pool
         20 pools hold $7.57B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.32B. Your trade is <0.01% of that pool.
         threshold: total: warn < $50.0K, block < $5.0K; trade/deepest pool: warn > 2%, block > 10%
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token
  PASS             Mint & freeze authority (SOL): mint: revoked · freeze: revoked
         Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check.
         threshold: mint authority → warn, freeze authority → block, CoinGecko mismatch → warn
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/So11111111111111111111111111111111111111112
  PASS             Token-2022 extensions (SOL): classic SPL Token (no extensions)
         Classic SPL Token program — no Token-2022 extensions possible.
         threshold: permanentDelegate → block, transferHook → warn, fee: warn ≥ 1 bps, block ≥ 500 bps
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/So11111111111111111111111111111111111111112
  PASS             Transaction simulation: skipped (no wallet given)
         Pass a wallet public key to simulate the exact swap transaction against mainnet.
         threshold: failure → block (simulated with sigVerify:false; never signed or sent)
```

<details><summary>Memo (markdown, every value links to its source)</summary>

**ALLOW** — swap 1 SOL ($72.21) → 33,963,500 Bonk

No check raised a warning under the active policy.

**All checks:**
- ✅ **Quote vs market price** (SOL→Bonk): [-0.46%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn) — The quote is within 0.46% of CoinGecko market prices ($72.21 in → $72.55 out). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn) · [CoinGecko onchain · token price (USD)](https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263)
- ✅ **Price impact**: [0.00%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn) — This trade moves the price by 0.00% along a 1-hop route (Scorch). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn)
- ✅ **Liquidity** (Bonk): [$786.8K total · trade = 0.03% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/pools?include=base_token,quote_token) — 20 pools hold $786.8K in total; the deepest (Bonk / USDC on meteora) holds $241.6K. Your trade is 0.03% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (Bonk): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263) — Both mint and freeze authority are revoked on-chain. CoinGecko token info agrees. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263) · [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info)
- ✅ **Token-2022 extensions** (Bonk): [classic SPL Token (no extensions)](https://explorer.solana.com/address/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263)
- ✅ **Holder concentration** (Bonk): [top 10 hold 40.6% · 1,020,936 holders](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info) — The 10 largest holders own 40.6% of supply across 1,020,936 holders. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info)
- ✅ **Token / pool age** (Bonk): [first pool 1246 days old](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/pools?include=base_token,quote_token) — The oldest of its top pools on CoinGecko was created 1246 days ago (Bonk / SOL). _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/pools?include=base_token,quote_token)
- ✅ **GeckoTerminal trust score** (Bonk): [61.9 / 100](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info) — GT score 61.9/100 (pool, transactions, creation, info and holders). _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info)
- ❔ **Honeypot flag** (Bonk): [unknown](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info) — CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info)
- ✅ **Liquidity** (SOL): [$7.57B total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token) — 20 pools hold $7.57B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.32B. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (SOL): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Token-2022 extensions** (SOL): [classic SPL Token (no extensions)](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Transaction simulation**: skipped (no wallet given) — Pass a wallet public key to simulate the exact swap transaction against mainnet.

_Data: GeckoTerminal public API by CoinGecko (keyless); Solana RPC api.mainnet-beta.solana.com; Jupiter quote API. Generated 2026-12-02T03:54:20.871Z. Data provided by [CoinGecko](https://www.coingecko.com/en/api). TailGuard never signs or sends transactions._

</details>

## SOL → USDC, 1 SOL → **ALLOW**

```text
$ pnpm preflight SOL USDC 1   # exit 0
TailGuard preflight · data: GeckoTerminal public API by CoinGecko (keyless) · RPC: api.mainnet-beta.solana.com

 ALLOW   ALLOW: all checks passed under the active policy.

  PASS             Quote vs market price (SOL→USDC): -0.11%
         The quote is within 0.11% of CoinGecko market prices ($72.21 in → $72.29 out).
         threshold: warn > 2%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn
         ↳ CoinGecko onchain · token price (USD): https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
  PASS             Price impact: <0.01%
         This trade moves the price by <0.01% along a 1-hop route (Phoenix).
         threshold: warn > 1%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn
  PASS             Liquidity (USDC): $72.70B total · trade = <0.01% of deepest pool
         20 pools hold $72.70B in total; the deepest (GRAM / USDC on raydium-clmm) holds $9.83B. Your trade is <0.01% of that pool.
         threshold: total: warn < $50.0K, block < $5.0K; trade/deepest pool: warn > 2%, block > 10%
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?include=base_token,quote_token
  PASS             Mint & freeze authority (USDC): mint: ACTIVE · freeze: ACTIVE
         mint authority is still set (BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG) — supply can be inflated; freeze authority is still set (7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar) — your tokens can be frozen. Expected for USDC (Circle) (trusted issuer in policy). No CoinGecko authority data was available to cross-check.
         threshold: mint authority → warn, freeze authority → block, CoinGecko mismatch → warn
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
  PASS             Token-2022 extensions (USDC): classic SPL Token (no extensions)
         Classic SPL Token program — no Token-2022 extensions possible.
         threshold: permanentDelegate → block, transferHook → warn, fee: warn ≥ 1 bps, block ≥ 500 bps
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
  PASS             Liquidity (SOL): $7.57B total · trade = <0.01% of deepest pool
         20 pools hold $7.57B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.32B. Your trade is <0.01% of that pool.
         threshold: total: warn < $50.0K, block < $5.0K; trade/deepest pool: warn > 2%, block > 10%
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token
  PASS             Mint & freeze authority (SOL): mint: revoked · freeze: revoked
         Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check.
         threshold: mint authority → warn, freeze authority → block, CoinGecko mismatch → warn
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/So11111111111111111111111111111111111111112
  PASS             Token-2022 extensions (SOL): classic SPL Token (no extensions)
         Classic SPL Token program — no Token-2022 extensions possible.
         threshold: permanentDelegate → block, transferHook → warn, fee: warn ≥ 1 bps, block ≥ 500 bps
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/So11111111111111111111111111111111111111112
  PASS             Transaction simulation: skipped (no wallet given)
         Pass a wallet public key to simulate the exact swap transaction against mainnet.
         threshold: failure → block (simulated with sigVerify:false; never signed or sent)
```

<details><summary>Memo (markdown, every value links to its source)</summary>

**ALLOW** — swap 1 SOL ($72.21) → 72.453 USDC

No check raised a warning under the active policy.

**All checks:**
- ✅ **Quote vs market price** (SOL→USDC): [-0.11%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn) — The quote is within 0.11% of CoinGecko market prices ($72.21 in → $72.29 out). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn) · [CoinGecko onchain · token price (USD)](https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v)
- ✅ **Price impact**: [<0.01%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn) — This trade moves the price by <0.01% along a 1-hop route (Phoenix). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn)
- ✅ **Liquidity** (USDC): [$72.70B total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?include=base_token,quote_token) — 20 pools hold $72.70B in total; the deepest (GRAM / USDC on raydium-clmm) holds $9.83B. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (USDC): [mint: ACTIVE · freeze: ACTIVE](https://explorer.solana.com/address/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v) — mint authority is still set (BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG) — supply can be inflated; freeze authority is still set (7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar) — your tokens can be frozen. Expected for USDC (Circle) (trusted issuer in policy). No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v)
- ✅ **Token-2022 extensions** (USDC): [classic SPL Token (no extensions)](https://explorer.solana.com/address/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v)
- ✅ **Liquidity** (SOL): [$7.57B total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token) — 20 pools hold $7.57B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.32B. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (SOL): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Token-2022 extensions** (SOL): [classic SPL Token (no extensions)](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Transaction simulation**: skipped (no wallet given) — Pass a wallet public key to simulate the exact swap transaction against mainnet.

_Data: GeckoTerminal public API by CoinGecko (keyless); Solana RPC api.mainnet-beta.solana.com; Jupiter quote API. Generated 2026-12-02T03:54:29.207Z. Data provided by [CoinGecko](https://www.coingecko.com/en/api). TailGuard never signs or sends transactions._

</details>

## SOL → WBH (fresh pool from the live new_pools feed: WBH / SOL, created 2026-12-02T03:52:31Z), 1 SOL → **BLOCK**

```text
$ pnpm preflight SOL BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe 1   # exit 1
TailGuard preflight · data: GeckoTerminal public API by CoinGecko (keyless) · RPC: api.mainnet-beta.solana.com

 BLOCK   BLOCK: Quote vs market price (SOL→WBH) block; Liquidity (WBH) warn; Token / pool age (WBH) warn

  BLOCK            Quote vs market price (SOL→WBH): no route
         Jupiter found no way to execute this swap (Jupiter quote: No routes found) — the token is not tradable at this size right now.
         threshold: warn > 2%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe&amount=1000000000&slippageBps=50&swapMode=ExactIn
  WARN             Liquidity (WBH): $22.3K total · trade = 0.32% of deepest pool
         1 pool hold $22.3K in total; the deepest (WBH / SOL on meteora-dbc) holds $22.3K. Your trade is 0.32% of that pool. That is below the $50.0K policy floor.
         threshold: total: warn < $50.0K, block < $5.0K; trade/deepest pool: warn > 2%, block > 10%
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/pools?include=base_token,quote_token
  PASS             Mint & freeze authority (WBH): mint: revoked · freeze: revoked
         Both mint and freeze authority are revoked on-chain. CoinGecko token info agrees.
         threshold: mint authority → warn, freeze authority → block, CoinGecko mismatch → warn
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info
  PASS             Token-2022 extensions (WBH): none risky
         Token-2022 mint with no risky extensions enabled.
         threshold: permanentDelegate → block, transferHook → warn, fee: warn ≥ 1 bps, block ≥ 500 bps
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe
  UNKNOWN          Holder concentration (WBH): unknown (source unavailable)
         Neither CoinGecko holder data nor the on-chain largest-accounts call was available.
         threshold: top-10 share: warn > 50%, block > 80%
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info
         ↳ Solana RPC · getTokenLargestAccounts (api.mainnet-beta.solana.com): https://explorer.solana.com/address/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe
  WARN             Token / pool age (WBH): first pool 2 min old
         Very new: its oldest listed pool was created only 2 min ago (WBH / SOL). New tokens have little track record.
         threshold: warn < 24 h
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/pools?include=base_token,quote_token
  WARN             GeckoTerminal trust score (WBH): 25.1 / 100
         Low GT score 25.1/100 — weak liquidity, activity, info or holder signals.
         threshold: warn < 40 (0–100)
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info
  UNKNOWN          Honeypot flag (WBH): unknown
         CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test.
         threshold: flagged → block
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info
  PASS             Liquidity (SOL): $7.57B total · trade = <0.01% of deepest pool
         20 pools hold $7.57B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.32B. Your trade is <0.01% of that pool.
         threshold: total: warn < $50.0K, block < $5.0K; trade/deepest pool: warn > 2%, block > 10%
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token
  PASS             Mint & freeze authority (SOL): mint: revoked · freeze: revoked
         Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check.
         threshold: mint authority → warn, freeze authority → block, CoinGecko mismatch → warn
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/So11111111111111111111111111111111111111112
  PASS             Token-2022 extensions (SOL): classic SPL Token (no extensions)
         Classic SPL Token program — no Token-2022 extensions possible.
         threshold: permanentDelegate → block, transferHook → warn, fee: warn ≥ 1 bps, block ≥ 500 bps
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/So11111111111111111111111111111111111111112
  PASS             Transaction simulation: skipped (no wallet given)
         Pass a wallet public key to simulate the exact swap transaction against mainnet.
         threshold: failure → block (simulated with sigVerify:false; never signed or sent)
```

<details><summary>Memo (markdown, every value links to its source)</summary>

**BLOCK** — swap 1 SOL ($72.21) → WBH

**Why it is blocked:**
- ⛔ Quote vs market price (SOL→WBH): Jupiter found no way to execute this swap (Jupiter quote: No routes found) — the token is not tradable at this size right now.
- ⚠️ Liquidity (WBH): 1 pool hold $22.3K in total; the deepest (WBH / SOL on meteora-dbc) holds $22.3K. Your trade is 0.32% of that pool. That is below the $50.0K policy floor.
- ⚠️ Token / pool age (WBH): Very new: its oldest listed pool was created only 2 min ago (WBH / SOL). New tokens have little track record.
- ⚠️ GeckoTerminal trust score (WBH): Low GT score 25.1/100 — weak liquidity, activity, info or holder signals.

**All checks:**
- ⛔ **Quote vs market price** (SOL→WBH): [no route](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe&amount=1000000000&slippageBps=50&swapMode=ExactIn) — Jupiter found no way to execute this swap (Jupiter quote: No routes found) — the token is not tradable at this size right now. _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe&amount=1000000000&slippageBps=50&swapMode=ExactIn)
- ⚠️ **Liquidity** (WBH): [$22.3K total · trade = 0.32% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/pools?include=base_token,quote_token) — 1 pool hold $22.3K in total; the deepest (WBH / SOL on meteora-dbc) holds $22.3K. Your trade is 0.32% of that pool. That is below the $50.0K policy floor. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (WBH): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe) — Both mint and freeze authority are revoked on-chain. CoinGecko token info agrees. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe) · [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info)
- ✅ **Token-2022 extensions** (WBH): [none risky](https://explorer.solana.com/address/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe) — Token-2022 mint with no risky extensions enabled. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe)
- ❔ **Holder concentration** (WBH): [unknown (source unavailable)](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info) — Neither CoinGecko holder data nor the on-chain largest-accounts call was available. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info) · [Solana RPC · getTokenLargestAccounts (api.mainnet-beta.solana.com)](https://explorer.solana.com/address/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe)
- ⚠️ **Token / pool age** (WBH): [first pool 2 min old](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/pools?include=base_token,quote_token) — Very new: its oldest listed pool was created only 2 min ago (WBH / SOL). New tokens have little track record. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/pools?include=base_token,quote_token)
- ⚠️ **GeckoTerminal trust score** (WBH): [25.1 / 100](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info) — Low GT score 25.1/100 — weak liquidity, activity, info or holder signals. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info)
- ❔ **Honeypot flag** (WBH): [unknown](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info) — CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/BdMkrs1uxQfkneNvCeLCMaB2pA1XAQBrfQTdTCrN8nRe/info)
- ✅ **Liquidity** (SOL): [$7.57B total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token) — 20 pools hold $7.57B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.32B. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (SOL): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Token-2022 extensions** (SOL): [classic SPL Token (no extensions)](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Transaction simulation**: skipped (no wallet given) — Pass a wallet public key to simulate the exact swap transaction against mainnet.

_Data: GeckoTerminal public API by CoinGecko (keyless); Solana RPC api.mainnet-beta.solana.com; Jupiter quote API. Generated 2026-12-02T03:54:43.486Z. Data provided by [CoinGecko](https://www.coingecko.com/en/api). TailGuard never signs or sends transactions._

</details>

## SOL → JUP, 1 SOL, with transaction simulation for public wallet 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM → **WARN**

```text
$ pnpm preflight SOL JUP 1 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM   # exit 0
TailGuard preflight · data: GeckoTerminal public API by CoinGecko (keyless) · RPC: api.mainnet-beta.solana.com

 WARN   WARN: Holder concentration (JUP) warn

  PASS             Quote vs market price (SOL→JUP): -0.22%
         The quote is within 0.22% of CoinGecko market prices ($72.21 in → $72.37 out).
         threshold: warn > 2%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn
         ↳ CoinGecko onchain · token price (USD): https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN
  PASS             Price impact: 0.01%
         This trade moves the price by 0.01% along a 1-hop route (Whirlpool).
         threshold: warn > 1%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn
  PASS             Liquidity (JUP): $3.67M total · trade = <0.01% of deepest pool
         20 pools hold $3.67M in total; the deepest (JUP / SOL on meteora) holds $1.64M. Your trade is <0.01% of that pool.
         threshold: total: warn < $50.0K, block < $5.0K; trade/deepest pool: warn > 2%, block > 10%
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?include=base_token,quote_token
  PASS             Mint & freeze authority (JUP): mint: revoked · freeze: revoked
         Both mint and freeze authority are revoked on-chain. CoinGecko token info agrees.
         threshold: mint authority → warn, freeze authority → block, CoinGecko mismatch → warn
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info
  PASS             Token-2022 extensions (JUP): classic SPL Token (no extensions)
         Classic SPL Token program — no Token-2022 extensions possible.
         threshold: permanentDelegate → block, transferHook → warn, fee: warn ≥ 1 bps, block ≥ 500 bps
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN
  WARN             Holder concentration (JUP): top 10 hold 64.6% · 825,199 holders
         The 10 largest holders own 64.6% of supply across 825,199 holders.
         threshold: top-10 share: warn > 50%, block > 80%
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info
  PASS             Token / pool age (JUP): first pool 1028 days old
         The oldest of its top pools on CoinGecko was created 1028 days ago (JUP / SOL 0.05%).
         threshold: warn < 24 h
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?include=base_token,quote_token
  PASS             GeckoTerminal trust score (JUP): 89.6 / 100
         GT score 89.6/100 (pool, transactions, creation, info and holders).
         threshold: warn < 40 (0–100)
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info
  UNKNOWN          Honeypot flag (JUP): unknown
         CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test.
         threshold: flagged → block
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info
  PASS             Liquidity (SOL): $7.57B total · trade = <0.01% of deepest pool
         20 pools hold $7.57B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.32B. Your trade is <0.01% of that pool.
         threshold: total: warn < $50.0K, block < $5.0K; trade/deepest pool: warn > 2%, block > 10%
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token
  PASS             Mint & freeze authority (SOL): mint: revoked · freeze: revoked
         Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check.
         threshold: mint authority → warn, freeze authority → block, CoinGecko mismatch → warn
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/So11111111111111111111111111111111111111112
  PASS             Token-2022 extensions (SOL): classic SPL Token (no extensions)
         Classic SPL Token program — no Token-2022 extensions possible.
         threshold: permanentDelegate → block, transferHook → warn, fee: warn ≥ 1 bps, block ≥ 500 bps
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/So11111111111111111111111111111111111111112
  PASS             Transaction simulation: succeeds · 33,751 CU · -0.997966 SOL, +304.41 JUP
         The exact swap transaction succeeds in simulation for 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM with balance changes -0.997966 SOL, +304.41 JUP.
         threshold: failure → block (simulated with sigVerify:false; never signed or sent)
         ↳ Jupiter · build swap transaction (unsigned): https://lite-api.jup.ag/swap/v1/swap
         ↳ Solana RPC · simulateTransaction (sigVerify:false, never sent) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM
```

<details><summary>Memo (markdown, every value links to its source)</summary>

**WARN** — swap 1 SOL ($72.21) → 304.41 JUP for wallet 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM

**Why it needs a second look:**
- ⚠️ Holder concentration (JUP): The 10 largest holders own 64.6% of supply across 825,199 holders.

**All checks:**
- ✅ **Quote vs market price** (SOL→JUP): [-0.22%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn) — The quote is within 0.22% of CoinGecko market prices ($72.21 in → $72.37 out). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn) · [CoinGecko onchain · token price (USD)](https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN)
- ✅ **Price impact**: [0.01%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn) — This trade moves the price by 0.01% along a 1-hop route (Whirlpool). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn)
- ✅ **Liquidity** (JUP): [$3.67M total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?include=base_token,quote_token) — 20 pools hold $3.67M in total; the deepest (JUP / SOL on meteora) holds $1.64M. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (JUP): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN) — Both mint and freeze authority are revoked on-chain. CoinGecko token info agrees. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN) · [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info)
- ✅ **Token-2022 extensions** (JUP): [classic SPL Token (no extensions)](https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN)
- ⚠️ **Holder concentration** (JUP): [top 10 hold 64.6% · 825,199 holders](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info) — The 10 largest holders own 64.6% of supply across 825,199 holders. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info)
- ✅ **Token / pool age** (JUP): [first pool 1028 days old](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?include=base_token,quote_token) — The oldest of its top pools on CoinGecko was created 1028 days ago (JUP / SOL 0.05%). _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?include=base_token,quote_token)
- ✅ **GeckoTerminal trust score** (JUP): [89.6 / 100](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info) — GT score 89.6/100 (pool, transactions, creation, info and holders). _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info)
- ❔ **Honeypot flag** (JUP): [unknown](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info) — CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info)
- ✅ **Liquidity** (SOL): [$7.57B total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token) — 20 pools hold $7.57B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.32B. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (SOL): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Token-2022 extensions** (SOL): [classic SPL Token (no extensions)](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Transaction simulation**: [succeeds · 33,751 CU · -0.997966 SOL, +304.41 JUP](https://lite-api.jup.ag/swap/v1/swap) — The exact swap transaction succeeds in simulation for 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM with balance changes -0.997966 SOL, +304.41 JUP. _Sources:_ [Jupiter · build swap transaction (unsigned)](https://lite-api.jup.ag/swap/v1/swap) · [Solana RPC · simulateTransaction (sigVerify:false, never sent) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM)

_Data: GeckoTerminal public API by CoinGecko (keyless); Solana RPC api.mainnet-beta.solana.com; Jupiter quote API. Generated 2026-12-02T03:55:48.107Z. Data provided by [CoinGecko](https://www.coingecko.com/en/api). TailGuard never signs or sends transactions._

</details>
