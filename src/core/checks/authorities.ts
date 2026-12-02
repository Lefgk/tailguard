import type { CgTokenInfoAttrs } from '../coingecko';
import type { Policy } from '../policy';
import type { ParsedMint } from '../solana';
import type { CheckResult, Source, Status } from '../types';
import { worst } from './util';

export interface AuthorityInput {
  mint: string;
  symbol: string;
  parsed: ParsedMint | null;
  rpcSource: Source;
  cg: CgTokenInfoAttrs | null;
  cgSource: Source | null;
  policy: Policy;
}

/** CoinGecko reports "yes"/"no" (or null). Normalise to boolean | null. */
function cgFlag(v: string | null | undefined): boolean | null {
  if (v == null) return null;
  const s = String(v).toLowerCase();
  if (s === 'yes' || s === 'true') return true;
  if (s === 'no' || s === 'false') return false;
  return null;
}

/** Mint & freeze authority, read from the SPL mint account on-chain and cross-checked against CoinGecko token info. */
export function checkAuthorities(i: AuthorityInput): CheckResult {
  const P = i.policy.authorities;
  const trusted = i.policy.trustedMints[i.mint];
  const sources = [i.rpcSource, ...(i.cgSource ? [i.cgSource] : [])];
  const base = {
    id: 'authorities',
    title: 'Mint & freeze authority',
    subject: i.symbol,
    critical: i.policy.criticalChecks.includes('authorities'),
    threshold: `mint authority → ${P.mintAuthority}, freeze authority → ${P.freezeAuthority}, CoinGecko mismatch → ${P.cgMismatch}`,
    sources,
  };
  const m = i.parsed;
  if (!m) {
    return {
      ...base,
      status: 'block',
      value: { isMint: false },
      display: 'not an SPL token mint',
      detail: `The address ${i.mint} is not an initialized SPL Token or Token-2022 mint on Solana mainnet.`,
    };
  }
  const cgMint = cgFlag(i.cg?.mint_authority);
  const cgFreeze = cgFlag(i.cg?.freeze_authority);
  const chainMint = m.mintAuthority != null;
  const chainFreeze = m.freezeAuthority != null;
  const mismatches: string[] = [];
  if (cgMint != null && cgMint !== chainMint) mismatches.push(`mint authority (CoinGecko: ${cgMint ? 'yes' : 'no'}, chain: ${chainMint ? 'yes' : 'no'})`);
  if (cgFreeze != null && cgFreeze !== chainFreeze) mismatches.push(`freeze authority (CoinGecko: ${cgFreeze ? 'yes' : 'no'}, chain: ${chainFreeze ? 'yes' : 'no'})`);

  const parts: Status[] = [];
  const notes: string[] = [];
  if (chainMint) {
    parts.push(trusted ? 'pass' : P.mintAuthority);
    notes.push(`mint authority is still set (${m.mintAuthority}) — supply can be inflated`);
  }
  if (chainFreeze) {
    parts.push(trusted ? 'pass' : P.freezeAuthority);
    notes.push(`freeze authority is still set (${m.freezeAuthority}) — your tokens can be frozen`);
  }
  if (mismatches.length) parts.push(P.cgMismatch);
  const status = worst(...parts);

  let detail: string;
  if (!chainMint && !chainFreeze) detail = 'Both mint and freeze authority are revoked on-chain.';
  else detail = notes.join('; ') + '.';
  if (trusted && (chainMint || chainFreeze)) detail += ` Expected for ${trusted} (trusted issuer in policy).`;
  if (mismatches.length) detail += ` CoinGecko disagrees with the chain on ${mismatches.join(' and ')}.`;
  else if (cgMint != null || cgFreeze != null) detail += ' CoinGecko token info agrees.';
  else detail += ' No CoinGecko authority data was available to cross-check.';

  return {
    ...base,
    status,
    value: {
      program: m.program,
      mintAuthority: m.mintAuthority,
      freezeAuthority: m.freezeAuthority,
      coingecko: { mint_authority: i.cg?.mint_authority ?? null, freeze_authority: i.cg?.freeze_authority ?? null },
      mismatches,
      trusted: trusted ?? null,
    },
    display: `mint: ${chainMint ? 'ACTIVE' : 'revoked'} · freeze: ${chainFreeze ? 'ACTIVE' : 'revoked'}${mismatches.length ? ' · CG mismatch' : ''}`,
    detail,
  };
}

const EXT_LABEL: Record<string, string> = {
  permanentDelegate: 'permanent delegate (can move or burn anyone’s tokens)',
  transferHook: 'transfer hook (custom program runs on every transfer)',
  transferFeeConfig: 'transfer fee',
  nonTransferable: 'non-transferable (soulbound)',
  defaultAccountState: 'default account state',
  pausableConfig: 'pausable (issuer can halt transfers)',
  pausable: 'pausable (issuer can halt transfers)',
  mintCloseAuthority: 'mint close authority',
  confidentialTransferMint: 'confidential transfers',
};

/** Flags risky Token-2022 mint extensions from the jsonParsed mint account. */
export function checkToken2022Extensions(i: { mint: string; symbol: string; parsed: ParsedMint | null; rpcSource: Source; policy: Policy }): CheckResult {
  const P = i.policy.token2022;
  const trusted = i.policy.trustedMints[i.mint];
  const base = {
    id: 'token2022_extensions',
    title: 'Token-2022 extensions',
    subject: i.symbol,
    critical: i.policy.criticalChecks.includes('token2022_extensions'),
    threshold: `permanentDelegate → ${P.permanentDelegate}, transferHook → ${P.transferHook}, fee: warn ≥ ${P.transferFeeWarnBps} bps, block ≥ ${P.transferFeeBlockBps} bps`,
    sources: [i.rpcSource],
  };
  const m = i.parsed;
  if (!m) return { ...base, status: 'unknown', value: null, display: 'unknown (not a mint)', detail: 'No mint account to inspect.' };
  if (m.program === 'spl-token') {
    return { ...base, status: 'pass', value: { program: m.program, flagged: [] }, display: 'classic SPL Token (no extensions)', detail: 'Classic SPL Token program — no Token-2022 extensions possible.' };
  }
  const flagged: { extension: string; level: Status; note: string }[] = [];
  const benign: string[] = [];
  for (const e of m.extensions) {
    const s = e.state ?? {};
    switch (e.extension) {
      case 'permanentDelegate':
        if (s.delegate) flagged.push({ extension: e.extension, level: P.permanentDelegate, note: `${EXT_LABEL.permanentDelegate}: ${s.delegate}` });
        else benign.push('permanentDelegate (unset)');
        break;
      case 'transferHook':
        if (s.programId) flagged.push({ extension: e.extension, level: P.transferHook, note: `${EXT_LABEL.transferHook}: program ${s.programId}` });
        else benign.push('transferHook (no program set)');
        break;
      case 'transferFeeConfig': {
        const bps = Math.max(Number(s.newerTransferFee?.transferFeeBasisPoints ?? 0), Number(s.olderTransferFee?.transferFeeBasisPoints ?? 0));
        if (bps >= P.transferFeeBlockBps) flagged.push({ extension: e.extension, level: 'block', note: `transfer fee ${bps / 100}% per transfer` });
        else if (bps >= P.transferFeeWarnBps) flagged.push({ extension: e.extension, level: 'warn', note: `transfer fee ${bps / 100}% per transfer` });
        else benign.push(`transferFeeConfig (0 bps${s.transferFeeConfigAuthority ? ', authority can raise it' : ''})`);
        break;
      }
      case 'nonTransferable':
        flagged.push({ extension: e.extension, level: P.nonTransferable, note: EXT_LABEL.nonTransferable });
        break;
      case 'defaultAccountState':
        if (String(s.accountState).toLowerCase() === 'frozen')
          flagged.push({ extension: e.extension, level: P.defaultAccountStateFrozen, note: 'new token accounts start frozen' });
        else benign.push(`defaultAccountState (${s.accountState})`);
        break;
      case 'pausable':
      case 'pausableConfig':
        flagged.push({ extension: e.extension, level: s.paused ? 'block' : P.pausable, note: s.paused ? 'transfers are currently PAUSED' : EXT_LABEL.pausableConfig });
        break;
      case 'mintCloseAuthority':
        if (s.closeAuthority) flagged.push({ extension: e.extension, level: P.mintCloseAuthority, note: `${EXT_LABEL.mintCloseAuthority}: ${s.closeAuthority}` });
        else benign.push('mintCloseAuthority (unset)');
        break;
      case 'confidentialTransferMint':
        flagged.push({ extension: e.extension, level: P.confidentialTransfer, note: EXT_LABEL.confidentialTransferMint });
        break;
      default:
        benign.push(e.extension);
    }
  }
  const status = trusted ? 'pass' : worst(...flagged.map((f) => f.level));
  let detail = flagged.length ? `Risky extensions: ${flagged.map((f) => f.note).join('; ')}.` : 'Token-2022 mint with no risky extensions enabled.';
  if (trusted && flagged.length) detail += ` Expected for ${trusted} (trusted issuer in policy).`;
  return {
    ...base,
    status,
    value: { program: m.program, flagged, other: benign, trusted: trusted ?? null },
    display: flagged.length ? flagged.map((f) => f.extension).join(', ') : 'none risky',
    detail,
  };
}
