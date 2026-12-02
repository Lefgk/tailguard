import { PublicKey } from '@solana/web3.js';
import { cg, includedToken, type CgPoolList, type CgTokenInfo, type CgTopHolders } from './coingecko';
import { dataTier } from './config';
import { checkAuthorities, checkToken2022Extensions } from './checks/authorities';
import { checkHolders, type LargestAccount } from './checks/holders';
import { checkLiquidity } from './checks/liquidity';
import { checkAge, checkGtScore, checkHoneypot } from './checks/profile';
import { unknownResult } from './checks/util';
import { buildMemo, oneLine } from './memo';
import { resolvePolicy, type Policy, type PolicyInput } from './policy';
import { rpc, rpcSource, sol, type ParsedMint } from './solana';
import { presetSymbol } from './tokens';
import { SourceError, type CheckResult, type DataTier, type Fetched, type Source, type Verdict } from './types';
import { computeVerdict } from './verdict';

type Maybe<T> = Fetched<T> | { error: unknown };
const ok = <T>(m: Maybe<T>): m is Fetched<T> => !('error' in m);
const settle = <T>(p: Promise<Fetched<T>>): Promise<Maybe<T>> => p.catch((error) => ({ error }));

export interface TokenData {
  mint: string;
  symbol: string;
  name: string;
  decimals: number | null;
  mintAcc: Maybe<ParsedMint | null>;
  info: Maybe<CgTokenInfo>;
  pools: Maybe<CgPoolList>;
  topHolders: Maybe<CgTopHolders> | null;
  largest: { accounts: LargestAccount[]; supplyRaw: string; sources: Source[]; holderCount: number | null } | { error: unknown } | null;
  imageUrl: string | null;
  coingeckoCoinId: string | null;
}

/** Fetch everything token-level checks need, in parallel. Each source fails independently. */
export async function fetchTokenData(mint: string, opts: { trusted?: boolean } = {}): Promise<TokenData> {
  const tier = cg.tier();
  // Trusted base assets (wSOL/USDC…) only need the on-chain mint + pools: saves CoinGecko calls on the keyless 10/min tier.
  const [mintAcc, info, pools, topHolders] = await Promise.all([
    settle(sol.getMint(mint)),
    opts.trusted ? Promise.resolve({ error: new Error('not fetched for trusted base asset') } as Maybe<CgTokenInfo>) : settle(cg.tokenInfo(mint)),
    settle(cg.tokenPools(mint)),
    tier === 'pro' && !opts.trusted ? settle(cg.topHolders(mint, 10)) : Promise.resolve(null),
  ]);
  const attrs = ok(info) ? info.data.data.attributes : null;
  const parsed = ok(mintAcc) ? mintAcc.data : null;

  // Holder fallback via RPC only when CoinGecko has no distribution and no paid top-holders.
  let largest: TokenData['largest'] = null;
  const hasCgHolders = attrs?.holders?.distribution_percentage?.top_10 != null;
  const hasTop = topHolders && ok(topHolders) && topHolders.data?.data?.attributes?.holders?.length;
  if (!opts.trusted && !hasCgHolders && !hasTop && parsed) largest = await fetchLargest(mint, parsed.supply, parsed.owner).catch((error) => ({ error }));

  let symbol = attrs?.symbol || presetSymbol(mint) || '';
  let name = attrs?.name || '';
  if ((!symbol || !name) && ok(pools)) {
    const t = includedToken(pools.data, `solana_${mint}`);
    symbol ||= t?.attributes.symbol ?? '';
    name ||= t?.attributes.name ?? '';
  }
  if ((!symbol || !name) && parsed) {
    const meta = parsed.extensions.find((e) => e.extension === 'tokenMetadata')?.state;
    symbol ||= meta?.symbol ?? '';
    name ||= meta?.name ?? '';
  }
  return {
    mint,
    symbol: symbol || mint,
    name: name || 'Unknown token',
    decimals: parsed?.decimals ?? attrs?.decimals ?? null,
    mintAcc,
    info,
    pools,
    topHolders,
    largest,
    imageUrl: attrs?.image_url && attrs.image_url !== 'missing.png' ? attrs.image_url : null,
    coingeckoCoinId: attrs?.coingecko_coin_id ?? null,
  };
}

const onCurve = (owner: string | null): boolean | null => {
  if (!owner) return null;
  try {
    return PublicKey.isOnCurve(new PublicKey(owner).toBytes());
  } catch {
    return null;
  }
};

/**
 * Holder fallback when CoinGecko has no distribution yet (typical for fresh tokens).
 * 1) getProgramAccounts filtered by mint (owner + amount slices) — works on public RPC and gives owners + holder count;
 * 2) else getTokenLargestAccounts + getMultipleAccounts for owners.
 */
async function fetchLargest(mint: string, supplyRaw: string, program: string) {
  try {
    const all = await sol.getHolderAccounts(mint, program);
    const sorted = all.data.filter((a) => BigInt(a.amountRaw) > 0n).sort((a, b) => (BigInt(b.amountRaw) > BigInt(a.amountRaw) ? 1 : -1));
    const accounts: LargestAccount[] = sorted.slice(0, 20).map((a) => ({ address: a.address, amountRaw: a.amountRaw, owner: a.owner, ownerOnCurve: onCurve(a.owner) }));
    return { accounts, supplyRaw, sources: [all.source], holderCount: sorted.length };
  } catch {
    /* fall through to getTokenLargestAccounts */
  }
  return fetchLargestViaLargestAccounts(mint, supplyRaw);
}

async function fetchLargestViaLargestAccounts(mint: string, supplyRaw: string) {
  const la = await sol.getTokenLargestAccounts(mint);
  const accts = la.data.value.slice(0, 20);
  const src2 = rpcSource('getMultipleAccounts', mint, 'Solana RPC · getMultipleAccounts (owners of largest token accounts)');
  let owners: (string | null)[] = accts.map(() => null);
  try {
    const r = await rpc<{ value: ({ data: { parsed?: { info?: { owner?: string } } } } | null)[] }>('getMultipleAccounts', [
      accts.map((a) => a.address),
      { encoding: 'jsonParsed', commitment: 'confirmed' },
    ]);
    owners = r.value.map((v) => v?.data?.parsed?.info?.owner ?? null);
  } catch {
    /* owners unresolved → treated as wallets (conservative: higher concentration) */
  }
  const accounts: LargestAccount[] = accts.map((a, i) => ({ address: a.address, amountRaw: a.amount, owner: owners[i], ownerOnCurve: onCurve(owners[i]) }));
  return { accounts, supplyRaw, sources: [la.source, src2], holderCount: null as number | null };
}

/** Token-level checks (liquidity, authorities, Token-2022, holders, age, GT score, honeypot). */
export function tokenChecks(td: TokenData, policy: Policy, tradeUsd: number | null): CheckResult[] {
  const out: CheckResult[] = [];
  const sym = td.symbol;
  const attrs = ok(td.info) ? td.info.data.data.attributes : null;
  const cgSource = ok(td.info) ? td.info.source : td.info.error instanceof SourceError ? td.info.error.source : null;
  const crit = (id: string) => policy.criticalChecks.includes(id);

  // 3. liquidity
  if (ok(td.pools)) out.push(checkLiquidity({ mint: td.mint, symbol: sym, pools: td.pools.data, tradeUsd, source: td.pools.source, policy }));
  else out.push(unknownResult({ id: 'liquidity', title: 'Liquidity', subject: sym, critical: crit('liquidity'), threshold: `total: warn < $${policy.liquidity.minTotalUsdWarn}` }, td.pools.error));

  // 4. authorities + Token-2022
  if (ok(td.mintAcc)) {
    out.push(checkAuthorities({ mint: td.mint, symbol: sym, parsed: td.mintAcc.data, rpcSource: td.mintAcc.source, cg: attrs, cgSource, policy }));
    out.push(checkToken2022Extensions({ mint: td.mint, symbol: sym, parsed: td.mintAcc.data, rpcSource: td.mintAcc.source, policy }));
  } else {
    out.push(unknownResult({ id: 'authorities', title: 'Mint & freeze authority', subject: sym, critical: crit('authorities'), threshold: 'on-chain mint account' }, td.mintAcc.error, cgSource ? [cgSource] : []));
    out.push(unknownResult({ id: 'token2022_extensions', title: 'Token-2022 extensions', subject: sym, critical: crit('token2022_extensions'), threshold: 'on-chain mint account' }, td.mintAcc.error));
  }

  // Trusted base assets (policy.trustedMints, e.g. wSOL/USDC): holder/age/score signals are not informative — skip them.
  if (policy.trustedMints[td.mint]) return out;

  // 5. holders
  out.push(
    checkHolders({
      mint: td.mint,
      symbol: sym,
      cg: attrs,
      cgSource,
      topHolders: td.topHolders && ok(td.topHolders) ? td.topHolders : null,
      rpc: td.largest && !('error' in td.largest) ? td.largest : td.largest && 'error' in td.largest ? { accounts: [], supplyRaw: '0', sources: [...(td.largest.error instanceof SourceError ? [td.largest.error.source] : [])] } : null,
      policy,
    }),
  );

  // 6. age / GT score / honeypot
  if (ok(td.pools)) out.push(checkAge({ mint: td.mint, symbol: sym, pools: td.pools.data, source: td.pools.source, policy }));
  else out.push(unknownResult({ id: 'age', title: 'Token / pool age', subject: sym, critical: crit('age'), threshold: `warn < ${policy.age.warnBelowHours} h` }, td.pools.error));
  if (ok(td.info)) {
    out.push(checkGtScore({ symbol: sym, cg: attrs, source: cgSource, policy }));
    out.push(checkHoneypot({ symbol: sym, cg: attrs, source: cgSource, policy }));
  } else {
    out.push(unknownResult({ id: 'gt_score', title: 'GeckoTerminal trust score', subject: sym, critical: crit('gt_score'), threshold: `warn < ${policy.gtScore.warnBelow}` }, td.info.error));
    out.push(unknownResult({ id: 'honeypot', title: 'Honeypot flag', subject: sym, critical: crit('honeypot'), threshold: `flagged → ${policy.honeypot.onTrue}` }, td.info.error));
  }
  return out;
}

export interface DiligenceReport {
  kind: 'token_due_diligence';
  verdict: Verdict;
  summary: string;
  reasons: ReturnType<typeof computeVerdict>['reasons'];
  token: {
    mint: string;
    symbol: string;
    name: string;
    decimals: number | null;
    program: string | null;
    priceUsd: number | null;
    priceSource: Source | null;
    imageUrl: string | null;
    coingeckoCoinId: string | null;
    links: { geckoterminal: string; explorer: string; coingecko: string | null };
  };
  checks: CheckResult[];
  memo: string;
  tier: DataTier;
  generatedAt: string;
}

export async function tokenDueDiligence(mint: string, policyInput?: PolicyInput | string | null, prefetched?: TokenData): Promise<DiligenceReport> {
  const policy = resolvePolicy(policyInput);
  const td = prefetched ?? (await fetchTokenData(mint));
  const checks = tokenChecks(td, policy, null);
  return buildDiligenceReport(td, checks);
}

export function buildDiligenceReport(td: TokenData, checks: CheckResult[]): DiligenceReport {
  const v = computeVerdict(checks);
  const tier = dataTier();
  const generatedAt = new Date().toISOString();
  // price from the deepest pool where the token is the base token (with its source link)
  let priceUsd: number | null = null;
  let priceSource: Source | null = null;
  if (ok(td.pools)) {
    const id = `solana_${td.mint}`;
    const asBase = td.pools.data.data
      .filter((p) => p.relationships.base_token.data.id === id && p.attributes.base_token_price_usd)
      .sort((a, b) => Number(b.attributes.reserve_in_usd ?? 0) - Number(a.attributes.reserve_in_usd ?? 0))[0];
    const asQuote = td.pools.data.data.find((p) => p.relationships.quote_token.data.id === id && p.attributes.quote_token_price_usd);
    const n = asBase ? Number(asBase.attributes.base_token_price_usd) : asQuote ? Number(asQuote.attributes.quote_token_price_usd) : NaN;
    if (Number.isFinite(n) && n > 0) {
      priceUsd = n;
      priceSource = td.pools.source;
    }
  }
  const memo = buildMemo({ headline: `token due diligence for ${td.symbol} (${td.mint})`, verdict: v, checks, tier, generatedAt });
  return {
    kind: 'token_due_diligence',
    verdict: v.verdict,
    summary: oneLine(v.verdict, v.reasons),
    reasons: v.reasons,
    token: {
      mint: td.mint,
      symbol: td.symbol,
      name: td.name,
      decimals: td.decimals,
      program: ok(td.mintAcc) ? (td.mintAcc.data?.program ?? null) : null,
      priceUsd,
      priceSource,
      imageUrl: td.imageUrl,
      coingeckoCoinId: td.coingeckoCoinId,
      links: {
        geckoterminal: `https://www.geckoterminal.com/solana/tokens/${td.mint}`,
        explorer: `https://explorer.solana.com/address/${td.mint}`,
        coingecko: td.coingeckoCoinId ? `https://www.coingecko.com/en/coins/${td.coingeckoCoinId}` : null,
      },
    },
    checks,
    memo,
    tier,
    generatedAt,
  };
}

export { ok as isFetched };
