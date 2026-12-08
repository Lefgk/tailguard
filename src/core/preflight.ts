import { cg } from './coingecko';
import { dataTier } from './config';
import { checkPriceGap } from './checks/priceGap';
import { checkPriceImpact } from './checks/priceImpact';
import { checkSimulation, isSlippageFailure, type BalanceDelta } from './checks/simulation';
import { fmtNum, fmtUsd, toRaw, toUi, unknownResult } from './checks/util';
import { fetchTokenData, isFetched, tokenChecks, type TokenData } from './diligence';
import { errMsg } from './http';
import { jup, type JupQuote } from './jupiter';
import { buildMemo, oneLine } from './memo';
import { resolvePolicy, type Policy, type PolicyInput } from './policy';
import { ata, isPubkey, rpc, sol, TOKEN_2022_PROGRAM, TOKEN_PROGRAM, WSOL } from './solana';
import { resolveMint } from './tokens';
import { InputError, SourceError, type CheckResult, type DataTier, type Source, type Verdict } from './types';
import { computeVerdict } from './verdict';

export interface PreflightRequest {
  inputMint: string;
  outputMint: string;
  /** Amount of the input token in UI units (e.g. "1.5" SOL). */
  amount: string | number;
  wallet?: string | null;
  /** Integer basis points 1–5000 (numeric strings accepted). Default 50. */
  slippageBps?: number | string;
  policy?: PolicyInput | string | null;
}

export interface PreflightReport {
  kind: 'preflight_swap';
  verdict: Verdict;
  summary: string;
  reasons: ReturnType<typeof computeVerdict>['reasons'];
  request: { inputMint: string; outputMint: string; amount: string; wallet: string | null; slippageBps: number };
  tokens: {
    in: { mint: string; symbol: string; decimals: number | null; priceUsd: number | null };
    out: { mint: string; symbol: string; decimals: number | null; priceUsd: number | null };
  };
  trade: { inUi: number; outUi: number | null; tradeUsd: number | null; minOutUi: number | null };
  quote: { url: string; outAmount: string; priceImpactPct: string; route: string[] } | null;
  simulation: CheckResult | null;
  checks: CheckResult[];
  memo: string;
  tier: DataTier;
  generatedAt: string;
}

export const SLIPPAGE_BPS = { default: 50, min: 1, max: 5000 };

/** Slippage in basis points: integer 1–5000 (0.01%–50%), default 50. Accepts numeric strings (form/CLI input). */
export function parseSlippageBps(v: unknown): number {
  if (v === undefined || v === null || v === '') return SLIPPAGE_BPS.default;
  const n = typeof v === 'string' ? Number(v.trim()) : typeof v === 'number' ? v : NaN;
  if (!Number.isInteger(n) || n < SLIPPAGE_BPS.min || n > SLIPPAGE_BPS.max)
    throw new InputError(`slippageBps must be a whole number from ${SLIPPAGE_BPS.min} to ${SLIPPAGE_BPS.max} (got ${JSON.stringify(v)}); 50 = 0.5%`);
  return n;
}

export async function preflightSwap(req: PreflightRequest): Promise<PreflightReport> {
  const policy = resolvePolicy(req.policy);
  const inputMint = resolveMint(req.inputMint);
  const outputMint = resolveMint(req.outputMint);
  if (inputMint === outputMint) throw new InputError('input and output mint are the same');
  const wallet = typeof req.wallet === 'string' ? req.wallet.trim() || null : null;
  if (wallet && !isPubkey(wallet)) throw new InputError(`wallet "${wallet}" is not a valid Solana public key`);
  const slippageBps = parseSlippageBps(req.slippageBps);
  if (req.amount == null || String(req.amount).trim() === '') throw new InputError('amount is required (UI units of the input token, e.g. 1.5)');
  const amountStr = String(req.amount).trim();
  // validate the format before spending any API calls (exact decimals are applied once the mint is read)
  if (!/^\d*\.?\d*$/.test(amountStr) || !(Number(amountStr) > 0)) throw new InputError(`invalid amount "${amountStr}": use a positive decimal number, e.g. 1.5`);

  const [tdIn, tdOut, prices] = await Promise.all([
    fetchTokenData(inputMint, { trusted: !!policy.trustedMints[inputMint] }),
    fetchTokenData(outputMint, { trusted: !!policy.trustedMints[outputMint] }),
    cg.tokenPrices([inputMint, outputMint]).catch((error) => ({ error })),
  ]);
  if (tdIn.decimals == null) {
    if (isFetched(tdIn.mintAcc) && tdIn.mintAcc.data == null) throw new InputError(`${inputMint} is not an SPL token mint (Solana RPC returned no mint account)`);
    throw new Error(`could not read decimals for input mint ${inputMint}: Solana RPC and CoinGecko are unavailable right now`);
  }
  const priceIn = 'error' in prices ? null : prices.data[inputMint];
  const priceOut = 'error' in prices ? null : prices.data[outputMint];
  const priceSources: Source[] = 'error' in prices ? (prices.error instanceof SourceError ? [prices.error.source] : []) : [prices.source];

  const amountRaw = toRaw(amountStr, tdIn.decimals);
  const inUi = toUi(amountRaw, tdIn.decimals);
  const tradeUsd = priceIn != null ? inUi * priceIn : null;

  const checks: CheckResult[] = [];
  let quote: JupQuote | null = null;
  let quoteSource: Source | null = null;
  try {
    const q = await jup.quote(inputMint, outputMint, amountRaw, slippageBps);
    quote = q.data;
    quoteSource = q.source;
  } catch (e) {
    const src = e instanceof SourceError ? e.source : null;
    const noRoute = /route|COULD_NOT_FIND|NO_ROUTES|TOKEN_NOT_TRADABLE|not tradable/i.test(errMsg(e)) && e instanceof SourceError && e.status === 400;
    const base = { title: 'Quote vs market price', subject: `${tdIn.symbol}→${tdOut.symbol}`, threshold: `warn > ${policy.priceGap.warnPct}%, block > ${policy.priceGap.blockPct}%` };
    if (noRoute) {
      checks.push({
        id: 'price_gap',
        ...base,
        critical: true,
        status: 'block',
        value: { noRoute: true, error: errMsg(e) },
        display: 'no route',
        detail: `Jupiter found no way to execute this swap (${errMsg(e)}) — the token is not tradable at this size right now.`,
        sources: src ? [src] : [],
      });
    } else {
      checks.push(unknownResult({ id: 'price_gap', ...base, critical: policy.criticalChecks.includes('price_gap') }, e, priceSources));
      checks.push(unknownResult({ id: 'price_impact', title: 'Price impact', critical: policy.criticalChecks.includes('price_impact'), threshold: `warn > ${policy.priceImpact.warnPct}%` }, e));
    }
  }
  if (quote && quoteSource) {
    if (tdOut.decimals == null) {
      checks.push(unknownResult({ id: 'price_gap', title: 'Quote vs market price', critical: true, threshold: '' }, new Error('output token decimals unknown'), [quoteSource]));
    } else {
      checks.push(
        checkPriceGap({ quote, inDecimals: tdIn.decimals, outDecimals: tdOut.decimals, inSymbol: tdIn.symbol, outSymbol: tdOut.symbol, inPriceUsd: priceIn, outPriceUsd: priceOut, quoteSource, priceSources, policy }),
      );
    }
    checks.push(checkPriceImpact(quote, quoteSource, policy));
  }

  // token-level checks: output token first (what you are buying), then input token
  checks.push(...tokenChecks(tdOut, policy, tradeUsd), ...tokenChecks(tdIn, policy, tradeUsd));

  // 7. simulation
  let simCheck: CheckResult;
  if (!wallet) simCheck = checkSimulation({ wallet: null, sources: [], policy });
  else if (!quote) simCheck = checkSimulation({ wallet, sources: [], policy, error: 'no Jupiter quote to build a transaction from' });
  else simCheck = await simulateSwap(quote, wallet, tdIn, tdOut, policy);
  checks.push(simCheck);

  const v = computeVerdict(checks);
  const tier = dataTier();
  const generatedAt = new Date().toISOString();
  const outUi = quote && tdOut.decimals != null ? toUi(quote.outAmount, tdOut.decimals) : null;
  const minOutUi = quote && tdOut.decimals != null ? toUi(quote.otherAmountThreshold, tdOut.decimals) : null;
  const headline = `swap ${fmtNum(inUi)} ${tdIn.symbol}${tradeUsd != null ? ` (${fmtUsd(tradeUsd)})` : ''} → ${outUi != null ? `${fmtNum(outUi)} ` : ''}${tdOut.symbol}${wallet ? ` for wallet ${wallet}` : ''}`;
  return {
    kind: 'preflight_swap',
    verdict: v.verdict,
    summary: oneLine(v.verdict, v.reasons),
    reasons: v.reasons,
    request: { inputMint, outputMint, amount: amountStr, wallet, slippageBps },
    tokens: {
      in: { mint: inputMint, symbol: tdIn.symbol, decimals: tdIn.decimals, priceUsd: priceIn },
      out: { mint: outputMint, symbol: tdOut.symbol, decimals: tdOut.decimals, priceUsd: priceOut },
    },
    trade: { inUi, outUi, tradeUsd, minOutUi },
    quote: quote && quoteSource ? { url: quoteSource.url, outAmount: quote.outAmount, priceImpactPct: quote.priceImpactPct, route: quote.routePlan.map((r) => r.swapInfo.label ?? r.swapInfo.ammKey) } : null,
    simulation: wallet ? simCheck : null,
    checks,
    memo: buildMemo({ headline, verdict: v, checks, tier, generatedAt }),
    tier,
    generatedAt,
  };
}

function programOf(td: TokenData): string {
  return isFetched(td.mintAcc) && td.mintAcc.data?.program === 'spl-token-2022' ? TOKEN_2022_PROGRAM : TOKEN_PROGRAM;
}

/** Reads a token amount from a jsonParsed or base64 token account. */
function tokenAmountOf(acc: any, decimals: number): number | null {
  if (!acc) return 0;
  const parsed = acc.data?.parsed?.info?.tokenAmount;
  if (parsed) return Number(parsed.uiAmountString ?? parsed.uiAmount ?? 0);
  if (Array.isArray(acc.data) && acc.data[1] === 'base64') {
    const buf = Buffer.from(acc.data[0], 'base64');
    if (buf.length >= 72) return Number(buf.readBigUInt64LE(64)) / 10 ** decimals;
  }
  return null;
}

/** Build the exact Jupiter swap tx for `wallet` and run simulateTransaction. Never signs, never sends. */
async function simulateSwap(quote: JupQuote, wallet: string, tdIn: TokenData, tdOut: TokenData, policy: Policy): Promise<CheckResult> {
  const sources: Source[] = [];
  try {
    const built = await jup.swapTx(quote, wallet);
    sources.push(built.source);
    // Watch the wallet (SOL) plus, per non-wSOL mint, its ATA and any other existing token accounts for that mint
    // (some wallets hold tokens in non-ATA accounts, and Jupiter may route output there).
    const groups: { label: string; mint: string; decimals: number; sol: boolean; accounts: string[] }[] = [{ label: 'SOL', mint: WSOL, decimals: 9, sol: true, accounts: [wallet] }];
    for (const td of [tdIn, tdOut]) {
      if (td.mint === WSOL || td.decimals == null) continue; // wSOL is wrapped/unwrapped inside the tx; the SOL delta covers it
      const accounts = new Set([ata(wallet, td.mint, programOf(td))]);
      try {
        const r = await rpc<{ value: { pubkey: string }[] }>('getTokenAccountsByOwner', [wallet, { mint: td.mint }, { encoding: 'base64', dataSlice: { offset: 0, length: 0 } }]);
        for (const a of r.value.slice(0, 10)) accounts.add(a.pubkey);
      } catch {
        /* ATA only */
      }
      groups.push({ label: td.symbol, mint: td.mint, decimals: td.decimals, sol: false, accounts: [...accounts] });
    }
    const addrs = groups.flatMap((g) => g.accounts);
    const pre = await rpc<{ value: any[] }>('getMultipleAccounts', [addrs, { encoding: 'jsonParsed', commitment: 'confirmed' }]);
    let sim = await sol.simulate(built.data.swapTransaction, wallet, addrs);
    let retryNote: string | undefined;
    if (sim.data.err != null && isSlippageFailure(sim.data)) {
      // Price moved between quote and simulation: re-quote once and simulate the fresh transaction.
      const q2 = await jup.quote(quote.inputMint, quote.outputMint, quote.inAmount, quote.slippageBps, true);
      const built2 = await jup.swapTx(q2.data, wallet);
      sources.push(q2.source);
      sim = await sol.simulate(built2.data.swapTransaction, wallet, addrs);
      retryNote = 'First simulation exceeded slippage; re-quoted once and simulated the fresh transaction.';
    }
    sources.push(sim.source);
    let k = 0;
    const deltas: BalanceDelta[] = groups.map((g) => {
      let preSum: number | null = 0;
      let postSum: number | null = sim.data.err != null ? null : 0;
      for (const _ of g.accounts) {
        const preAcc = pre.value[k];
        const postAcc = sim.data.accounts?.[k];
        k++;
        const preV = g.sol ? (preAcc ? preAcc.lamports / 1e9 : 0) : tokenAmountOf(preAcc, g.decimals);
        const postV = postAcc === undefined ? null : g.sol ? (postAcc ? postAcc.lamports / 1e9 : 0) : tokenAmountOf(postAcc, g.decimals);
        preSum = preSum == null || preV == null ? null : preSum + preV;
        postSum = postSum == null || postV == null ? null : postSum + postV;
      }
      return { label: g.label, mint: g.mint, account: g.accounts.join(','), pre: preSum, post: postSum, delta: preSum != null && postSum != null ? postSum - preSum : null };
    });
    return checkSimulation({ wallet, sim: sim.data, deltas, sources, policy, note: retryNote });
  } catch (e) {
    if (e instanceof SourceError) sources.push(e.source);
    return checkSimulation({ wallet, sources, policy, error: errMsg(e) });
  }
}
