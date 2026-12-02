# Sample runs (live, unedited)

Recorded 2026-12-02T04:05:33.065Z with `pnpm preflight` · data tier: GeckoTerminal public API by CoinGecko (keyless) · Solana RPC: api.mainnet-beta.solana.com.
The fresh token was taken from the live feed [https://api.geckoterminal.com/api/v2/networks/solana/new_pools?include=base_token,quote_token&page=1](https://api.geckoterminal.com/api/v2/networks/solana/new_pools?include=base_token,quote_token&page=1). Exit code 1 = BLOCK.

## SOL → BONK, 1 SOL → **ALLOW**

```text
$ pnpm preflight SOL BONK 1   # exit 0
TailGuard preflight · data: GeckoTerminal public API by CoinGecko (keyless) · RPC: api.mainnet-beta.solana.com

 ALLOW   ALLOW: all checks passed under the active policy.

  PASS             Quote vs market price (SOL→Bonk): -0.63%
         The quote is within 0.63% of CoinGecko market prices ($72.21 in → $72.67 out).
         threshold: warn > 2%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn
         ↳ CoinGecko onchain · token price (USD): https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263
  PASS             Price impact: 0.05%
         This trade moves the price by 0.05% along a 1-hop route (Scorch).
         threshold: warn > 1%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn
  PASS             Liquidity (Bonk): $790.2K total · trade = 0.03% of deepest pool
         20 pools hold $790.2K in total; the deepest (Bonk / USDC on meteora) holds $245.5K. Your trade is 0.03% of that pool.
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
  PASS             Holder concentration (Bonk): top 10 hold 40.6% · 1,021,022 holders
         The 10 largest holders own 40.6% of supply across 1,021,022 holders.
         threshold: top-10 share: warn > 50%, block > 80%
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info
  PASS             Token / pool age (Bonk): oldest pool 1246 days old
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
  PASS             Liquidity (SOL): $7.60B total · trade = <0.01% of deepest pool
         20 pools hold $7.60B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.33B. Your trade is <0.01% of that pool.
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

**ALLOW** — swap 1 SOL ($72.21) → 33,885,500 Bonk

No check raised a warning under the active policy.

**All checks:**
- ✅ **Quote vs market price** (SOL→Bonk): [-0.63%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn) — The quote is within 0.63% of CoinGecko market prices ($72.21 in → $72.67 out). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn) · [CoinGecko onchain · token price (USD)](https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263)
- ✅ **Price impact**: [0.05%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn) — This trade moves the price by 0.05% along a 1-hop route (Scorch). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263&amount=1000000000&slippageBps=50&swapMode=ExactIn)
- ✅ **Liquidity** (Bonk): [$790.2K total · trade = 0.03% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/pools?include=base_token,quote_token) — 20 pools hold $790.2K in total; the deepest (Bonk / USDC on meteora) holds $245.5K. Your trade is 0.03% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (Bonk): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263) — Both mint and freeze authority are revoked on-chain. CoinGecko token info agrees. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263) · [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info)
- ✅ **Token-2022 extensions** (Bonk): [classic SPL Token (no extensions)](https://explorer.solana.com/address/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263)
- ✅ **Holder concentration** (Bonk): [top 10 hold 40.6% · 1,021,022 holders](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info) — The 10 largest holders own 40.6% of supply across 1,021,022 holders. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info)
- ✅ **Token / pool age** (Bonk): [oldest pool 1246 days old](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/pools?include=base_token,quote_token) — The oldest of its top pools on CoinGecko was created 1246 days ago (Bonk / SOL). _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/pools?include=base_token,quote_token)
- ✅ **GeckoTerminal trust score** (Bonk): [61.9 / 100](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info) — GT score 61.9/100 (pool, transactions, creation, info and holders). _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info)
- ❔ **Honeypot flag** (Bonk): [unknown](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info) — CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263/info)
- ✅ **Liquidity** (SOL): [$7.60B total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token) — 20 pools hold $7.60B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.33B. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (SOL): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Token-2022 extensions** (SOL): [classic SPL Token (no extensions)](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Transaction simulation**: skipped (no wallet given) — Pass a wallet public key to simulate the exact swap transaction against mainnet.

_Data: GeckoTerminal public API by CoinGecko (keyless); Solana RPC api.mainnet-beta.solana.com; Jupiter quote API. Generated 2026-12-02T04:06:12.150Z. Data provided by [CoinGecko](https://www.coingecko.com/en/api). TailGuard never signs or sends transactions._

</details>

## SOL → USDC, 1 SOL → **ALLOW**

```text
$ pnpm preflight SOL USDC 1   # exit 0
TailGuard preflight · data: GeckoTerminal public API by CoinGecko (keyless) · RPC: api.mainnet-beta.solana.com

 ALLOW   ALLOW: all checks passed under the active policy.

  PASS             Quote vs market price (SOL→USDC): -0.25%
         The quote is within 0.25% of CoinGecko market prices ($72.21 in → $72.40 out).
         threshold: warn > 2%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn
         ↳ CoinGecko onchain · token price (USD): https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
  PASS             Price impact: 0.00%
         This trade moves the price by 0.00% along a 1-hop route (Phoenix).
         threshold: warn > 1%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn
  PASS             Liquidity (USDC): $72.46B total · trade = <0.01% of deepest pool
         20 pools hold $72.46B in total; the deepest (GRAM / USDC on raydium-clmm) holds $9.89B. Your trade is <0.01% of that pool.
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
  PASS             Liquidity (SOL): $7.60B total · trade = <0.01% of deepest pool
         20 pools hold $7.60B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.33B. Your trade is <0.01% of that pool.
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

**ALLOW** — swap 1 SOL ($72.21) → 72.56 USDC

No check raised a warning under the active policy.

**All checks:**
- ✅ **Quote vs market price** (SOL→USDC): [-0.25%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn) — The quote is within 0.25% of CoinGecko market prices ($72.21 in → $72.40 out). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn) · [CoinGecko onchain · token price (USD)](https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v)
- ✅ **Price impact**: [0.00%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn) — This trade moves the price by 0.00% along a 1-hop route (Phoenix). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=1000000000&slippageBps=50&swapMode=ExactIn)
- ✅ **Liquidity** (USDC): [$72.46B total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?include=base_token,quote_token) — 20 pools hold $72.46B in total; the deepest (GRAM / USDC on raydium-clmm) holds $9.89B. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (USDC): [mint: ACTIVE · freeze: ACTIVE](https://explorer.solana.com/address/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v) — mint authority is still set (BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG) — supply can be inflated; freeze authority is still set (7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar) — your tokens can be frozen. Expected for USDC (Circle) (trusted issuer in policy). No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v)
- ✅ **Token-2022 extensions** (USDC): [classic SPL Token (no extensions)](https://explorer.solana.com/address/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v)
- ✅ **Liquidity** (SOL): [$7.60B total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token) — 20 pools hold $7.60B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.33B. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (SOL): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Token-2022 extensions** (SOL): [classic SPL Token (no extensions)](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Transaction simulation**: skipped (no wallet given) — Pass a wallet public key to simulate the exact swap transaction against mainnet.

_Data: GeckoTerminal public API by CoinGecko (keyless); Solana RPC api.mainnet-beta.solana.com; Jupiter quote API. Generated 2026-12-02T04:06:13.667Z. Data provided by [CoinGecko](https://www.coingecko.com/en/api). TailGuard never signs or sends transactions._

</details>

## SOL → CHEEMS (fresh pool from the live new_pools feed: CHEEMS / Bonk, created 2026-12-02T04:04:01Z), 1 SOL → **BLOCK**

```text
$ pnpm preflight SOL 8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk 1   # exit 1
TailGuard preflight · data: GeckoTerminal public API by CoinGecko (keyless) · RPC: api.mainnet-beta.solana.com

 BLOCK   BLOCK: Quote vs market price (SOL→CHEEMS) block; Price impact warn; Liquidity (CHEEMS) warn

  BLOCK            Quote vs market price (SOL→CHEEMS): 10.05%
         You would receive $64.95 of CHEEMS for $72.21 of SOL: 10.05% below market.
         threshold: warn > 2%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk&amount=1000000000&slippageBps=50&swapMode=ExactIn
         ↳ CoinGecko onchain · token price (USD): https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk
  WARN             Price impact: 3.13%
         This trade alone moves the price by 3.13% — the pools on this route are thin for this size.
         threshold: warn > 1%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk&amount=1000000000&slippageBps=50&swapMode=ExactIn
  WARN             Liquidity (CHEEMS): $12.2K total · trade = 0.59% of deepest pool
         2 pools hold $12.2K in total; the deepest (CHEEMS / Bonk on raydium) holds $12.2K. Your trade is 0.59% of that pool. That is below the $50.0K policy floor.
         threshold: total: warn < $50.0K, block < $5.0K; trade/deepest pool: warn > 2%, block > 10%
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/pools?include=base_token,quote_token
  PASS             Mint & freeze authority (CHEEMS): mint: revoked · freeze: revoked
         Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check.
         threshold: mint authority → warn, freeze authority → block, CoinGecko mismatch → warn
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/info
  PASS             Token-2022 extensions (CHEEMS): classic SPL Token (no extensions)
         Classic SPL Token program — no Token-2022 extensions possible.
         threshold: permanentDelegate → block, transferHook → warn, fee: warn ≥ 1 bps, block ≥ 500 bps
         ↳ Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk
  PASS             Holder concentration (CHEEMS): top 10 wallets hold 22.9% · 143 holders
         CoinGecko has no holder data yet; on-chain (143 token accounts with a balance), the 10 largest wallet-owned accounts hold 22.9% of supply (program-owned accounts such as pool vaults or bonding curves hold another 21.2%).
         threshold: top-10 share: warn > 50%, block > 80%
         ↳ Solana RPC · getProgramAccounts (all token accounts of this mint): https://explorer.solana.com/address/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/info
  WARN             Token / pool age (CHEEMS): oldest pool 1.1 h old
         Very new: its oldest listed pool was created only 1.1 h ago (CHEEMS / Bonk). New tokens have little track record.
         threshold: warn < 24 h
         ↳ CoinGecko onchain · top pools for token: https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/pools?include=base_token,quote_token
  PASS             GeckoTerminal trust score (CHEEMS): 41.2 / 100
         GT score 41.2/100 (pool, transactions, creation, info and holders).
         threshold: warn < 40 (0–100)
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/info
  UNKNOWN          Honeypot flag (CHEEMS): unknown
         CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test.
         threshold: flagged → block
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/info
  PASS             Liquidity (SOL): $7.60B total · trade = <0.01% of deepest pool
         20 pools hold $7.60B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.33B. Your trade is <0.01% of that pool.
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

**BLOCK** — swap 1 SOL ($72.21) → 2,432,930.92 CHEEMS

**Why it is blocked:**
- ⛔ Quote vs market price (SOL→CHEEMS): You would receive $64.95 of CHEEMS for $72.21 of SOL: 10.05% below market.
- ⚠️ Price impact: This trade alone moves the price by 3.13% — the pools on this route are thin for this size.
- ⚠️ Liquidity (CHEEMS): 2 pools hold $12.2K in total; the deepest (CHEEMS / Bonk on raydium) holds $12.2K. Your trade is 0.59% of that pool. That is below the $50.0K policy floor.
- ⚠️ Token / pool age (CHEEMS): Very new: its oldest listed pool was created only 1.1 h ago (CHEEMS / Bonk). New tokens have little track record.

**All checks:**
- ⛔ **Quote vs market price** (SOL→CHEEMS): [10.05%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk&amount=1000000000&slippageBps=50&swapMode=ExactIn) — You would receive $64.95 of CHEEMS for $72.21 of SOL: 10.05% below market. _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk&amount=1000000000&slippageBps=50&swapMode=ExactIn) · [CoinGecko onchain · token price (USD)](https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk)
- ⚠️ **Price impact**: [3.13%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk&amount=1000000000&slippageBps=50&swapMode=ExactIn) — This trade alone moves the price by 3.13% — the pools on this route are thin for this size. _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk&amount=1000000000&slippageBps=50&swapMode=ExactIn)
- ⚠️ **Liquidity** (CHEEMS): [$12.2K total · trade = 0.59% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/pools?include=base_token,quote_token) — 2 pools hold $12.2K in total; the deepest (CHEEMS / Bonk on raydium) holds $12.2K. Your trade is 0.59% of that pool. That is below the $50.0K policy floor. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (CHEEMS): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk) — Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk) · [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/info)
- ✅ **Token-2022 extensions** (CHEEMS): [classic SPL Token (no extensions)](https://explorer.solana.com/address/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk)
- ✅ **Holder concentration** (CHEEMS): [top 10 wallets hold 22.9% · 143 holders](https://explorer.solana.com/address/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk) — CoinGecko has no holder data yet; on-chain (143 token accounts with a balance), the 10 largest wallet-owned accounts hold 22.9% of supply (program-owned accounts such as pool vaults or bonding curves hold another 21.2%). _Sources:_ [Solana RPC · getProgramAccounts (all token accounts of this mint)](https://explorer.solana.com/address/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk) · [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/info)
- ⚠️ **Token / pool age** (CHEEMS): [oldest pool 1.1 h old](https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/pools?include=base_token,quote_token) — Very new: its oldest listed pool was created only 1.1 h ago (CHEEMS / Bonk). New tokens have little track record. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/pools?include=base_token,quote_token)
- ✅ **GeckoTerminal trust score** (CHEEMS): [41.2 / 100](https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/info) — GT score 41.2/100 (pool, transactions, creation, info and holders). _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/info)
- ❔ **Honeypot flag** (CHEEMS): [unknown](https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/info) — CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/8ousp9P18TXnPyuBpmmEKxkHvaX5BDAb2kie7KXMbonk/info)
- ✅ **Liquidity** (SOL): [$7.60B total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token) — 20 pools hold $7.60B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.33B. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (SOL): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Token-2022 extensions** (SOL): [classic SPL Token (no extensions)](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Transaction simulation**: skipped (no wallet given) — Pass a wallet public key to simulate the exact swap transaction against mainnet.

_Data: GeckoTerminal public API by CoinGecko (keyless); Solana RPC api.mainnet-beta.solana.com; Jupiter quote API. Generated 2026-12-02T04:07:15.884Z. Data provided by [CoinGecko](https://www.coingecko.com/en/api). TailGuard never signs or sends transactions._

</details>

## SOL → JUP, 1 SOL, with transaction simulation for public wallet 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM → **WARN**

```text
$ pnpm preflight SOL JUP 1 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM   # exit 0
TailGuard preflight · data: GeckoTerminal public API by CoinGecko (keyless) · RPC: api.mainnet-beta.solana.com

 WARN   WARN: Holder concentration (JUP) warn

  PASS             Quote vs market price (SOL→JUP): 0.10%
         The quote is within 0.10% of CoinGecko market prices ($72.21 in → $72.14 out).
         threshold: warn > 2%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn
         ↳ CoinGecko onchain · token price (USD): https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN
  PASS             Price impact: 0.01%
         This trade moves the price by 0.01% along a 1-hop route (Whirlpool).
         threshold: warn > 1%, block > 5%
         ↳ Jupiter · swap quote: https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn
  PASS             Liquidity (JUP): $3.68M total · trade = <0.01% of deepest pool
         20 pools hold $3.68M in total; the deepest (JUP / SOL on meteora) holds $1.64M. Your trade is <0.01% of that pool.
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
  WARN             Holder concentration (JUP): top 10 hold 64.6% · 825,204 holders
         The 10 largest holders own 64.6% of supply across 825,204 holders.
         threshold: top-10 share: warn > 50%, block > 80%
         ↳ CoinGecko onchain · token info: https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info
  PASS             Token / pool age (JUP): oldest pool 1028 days old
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
  PASS             Liquidity (SOL): $7.60B total · trade = <0.01% of deepest pool
         20 pools hold $7.60B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.33B. Your trade is <0.01% of that pool.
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
  PASS             Transaction simulation: succeeds · 33,526 CU · -0.997966 SOL, +302.79 JUP
         The exact swap transaction succeeds in simulation for 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM with balance changes -0.997966 SOL, +302.79 JUP.
         threshold: failure → block (simulated with sigVerify:false; never signed or sent)
         ↳ Jupiter · build swap transaction (unsigned): https://lite-api.jup.ag/swap/v1/swap
         ↳ Solana RPC · simulateTransaction (sigVerify:false, never sent) via api.mainnet-beta.solana.com: https://explorer.solana.com/address/9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM
```

<details><summary>Memo (markdown, every value links to its source)</summary>

**WARN** — swap 1 SOL ($72.21) → 302.79 JUP for wallet 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM

**Why it needs a second look:**
- ⚠️ Holder concentration (JUP): The 10 largest holders own 64.6% of supply across 825,204 holders.

**All checks:**
- ✅ **Quote vs market price** (SOL→JUP): [0.10%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn) — The quote is within 0.10% of CoinGecko market prices ($72.21 in → $72.14 out). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn) · [CoinGecko onchain · token price (USD)](https://api.geckoterminal.com/api/v2/simple/networks/solana/token_price/So11111111111111111111111111111111111111112,JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN)
- ✅ **Price impact**: [0.01%](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn) — This trade moves the price by 0.01% along a 1-hop route (Whirlpool). _Sources:_ [Jupiter · swap quote](https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=1000000000&slippageBps=50&swapMode=ExactIn)
- ✅ **Liquidity** (JUP): [$3.68M total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?include=base_token,quote_token) — 20 pools hold $3.68M in total; the deepest (JUP / SOL on meteora) holds $1.64M. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (JUP): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN) — Both mint and freeze authority are revoked on-chain. CoinGecko token info agrees. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN) · [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info)
- ✅ **Token-2022 extensions** (JUP): [classic SPL Token (no extensions)](https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN)
- ⚠️ **Holder concentration** (JUP): [top 10 hold 64.6% · 825,204 holders](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info) — The 10 largest holders own 64.6% of supply across 825,204 holders. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info)
- ✅ **Token / pool age** (JUP): [oldest pool 1028 days old](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?include=base_token,quote_token) — The oldest of its top pools on CoinGecko was created 1028 days ago (JUP / SOL 0.05%). _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/pools?include=base_token,quote_token)
- ✅ **GeckoTerminal trust score** (JUP): [89.6 / 100](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info) — GT score 89.6/100 (pool, transactions, creation, info and holders). _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info)
- ❔ **Honeypot flag** (JUP): [unknown](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info) — CoinGecko has no honeypot verdict for this token (common on Solana). A swap simulation with a wallet is the stronger test. _Sources:_ [CoinGecko onchain · token info](https://api.geckoterminal.com/api/v2/networks/solana/tokens/JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN/info)
- ✅ **Liquidity** (SOL): [$7.60B total · trade = <0.01% of deepest pool](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token) — 20 pools hold $7.60B in total; the deepest (MONERO / SOL on raydium-clmm) holds $2.33B. Your trade is <0.01% of that pool. _Sources:_ [CoinGecko onchain · top pools for token](https://api.geckoterminal.com/api/v2/networks/solana/tokens/So11111111111111111111111111111111111111112/pools?include=base_token,quote_token)
- ✅ **Mint & freeze authority** (SOL): [mint: revoked · freeze: revoked](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Both mint and freeze authority are revoked on-chain. No CoinGecko authority data was available to cross-check. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Token-2022 extensions** (SOL): [classic SPL Token (no extensions)](https://explorer.solana.com/address/So11111111111111111111111111111111111111112) — Classic SPL Token program — no Token-2022 extensions possible. _Sources:_ [Solana RPC · getAccountInfo(mint, jsonParsed) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/So11111111111111111111111111111111111111112)
- ✅ **Transaction simulation**: [succeeds · 33,526 CU · -0.997966 SOL, +302.79 JUP](https://lite-api.jup.ag/swap/v1/swap) — The exact swap transaction succeeds in simulation for 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM with balance changes -0.997966 SOL, +302.79 JUP. _Sources:_ [Jupiter · build swap transaction (unsigned)](https://lite-api.jup.ag/swap/v1/swap) · [Solana RPC · simulateTransaction (sigVerify:false, never sent) via api.mainnet-beta.solana.com](https://explorer.solana.com/address/9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM)

_Data: GeckoTerminal public API by CoinGecko (keyless); Solana RPC api.mainnet-beta.solana.com; Jupiter quote API. Generated 2026-12-02T04:08:17.991Z. Data provided by [CoinGecko](https://www.coingecko.com/en/api). TailGuard never signs or sends transactions._

</details>
