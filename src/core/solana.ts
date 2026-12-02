/** Minimal Solana JSON-RPC client (read-only + simulateTransaction). Never signs, never sends. */
import { PublicKey } from '@solana/web3.js';
import { getConfig, rpcLabel } from './config';
import { fetchJson, setHostSpacing, errMsg, HttpError } from './http';
import { SourceError, type Fetched, type Source } from './types';

export const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
export const ATA_PROGRAM = 'ATokenGPvbdGVxr1b2hvZbsiqW1xWph4kmvbXv1Ze2Ub';
export const WSOL = 'So11111111111111111111111111111111111111112';

export const explorer = {
  address: (a: string) => `https://explorer.solana.com/address/${a}`,
  tx: (s: string) => `https://explorer.solana.com/tx/${s}`,
};

export function isPubkey(s: string): boolean {
  try {
    return new PublicKey(s).toBase58() === s;
  } catch {
    return false;
  }
}

export function rpcSource(method: string, account: string, label?: string): Source {
  return { kind: 'solana-rpc', method, label: label ?? `Solana RPC · ${method} (${rpcLabel(getConfig().rpcUrl)})`, url: explorer.address(account) };
}

export class RpcError extends Error {
  constructor(
    message: string,
    public code?: number,
    public data?: unknown,
  ) {
    super(message);
    this.name = 'RpcError';
  }
}

let rpcId = 1;
export async function rpc<T>(method: string, params: unknown[], opts: { ttlMs?: number; retries?: number } = {}): Promise<T> {
  const url = getConfig().rpcUrl;
  setHostSpacing(new URL(url).host, 150);
  const res = await fetchJson<{ result?: T; error?: { code: number; message: string; data?: unknown } }>(url, {
    method: 'POST',
    body: { jsonrpc: '2.0', id: rpcId++, method, params },
    ttlMs: opts.ttlMs ?? 0,
    timeoutMs: 20_000,
    retries: opts.retries ?? 3,
  });
  if (res.error) {
    // public RPC sometimes returns 429-equivalent inside the JSON body
    throw new RpcError(`${method}: ${res.error.message}`, res.error.code, res.error.data);
  }
  return res.result as T;
}

async function wrap<T>(source: Source, fn: () => Promise<T>): Promise<Fetched<T>> {
  try {
    return { data: await fn(), source };
  } catch (e) {
    throw new SourceError(`${source.method}: ${errMsg(e)}`, source, e instanceof HttpError ? e.status : undefined);
  }
}

// ---------- mint ----------
export interface MintExtension {
  extension: string;
  state?: any;
}
export interface ParsedMint {
  program: 'spl-token' | 'spl-token-2022';
  owner: string;
  decimals: number;
  supply: string;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  isInitialized: boolean;
  extensions: MintExtension[];
}

interface AccountInfoResp {
  value: null | {
    owner: string;
    data: { program?: string; parsed?: { type: string; info: any } } | [string, string];
  };
}

/** Parse a jsonParsed getAccountInfo result into a mint. Returns null if the account is not an SPL mint. */
export function parseMintAccount(resp: AccountInfoResp): ParsedMint | null {
  const v = resp?.value;
  if (!v || Array.isArray(v.data)) return null;
  const parsed = v.data.parsed;
  if (!parsed || parsed.type !== 'mint') return null;
  const i = parsed.info;
  return {
    program: v.owner === TOKEN_2022_PROGRAM ? 'spl-token-2022' : 'spl-token',
    owner: v.owner,
    decimals: i.decimals,
    supply: String(i.supply),
    mintAuthority: i.mintAuthority ?? null,
    freezeAuthority: i.freezeAuthority ?? null,
    isInitialized: !!i.isInitialized,
    extensions: Array.isArray(i.extensions) ? i.extensions : [],
  };
}

export const sol = {
  async getMintRaw(mint: string): Promise<Fetched<AccountInfoResp>> {
    return wrap(rpcSource('getAccountInfo', mint, `Solana RPC · getAccountInfo(mint, jsonParsed) via ${rpcLabel(getConfig().rpcUrl)}`), () =>
      rpc<AccountInfoResp>('getAccountInfo', [mint, { encoding: 'jsonParsed', commitment: 'confirmed' }], { ttlMs: 60_000 }),
    );
  },

  async getMint(mint: string): Promise<Fetched<ParsedMint | null>> {
    const r = await sol.getMintRaw(mint);
    return { data: parseMintAccount(r.data), source: r.source };
  },

  getTokenLargestAccounts(mint: string) {
    return wrap(rpcSource('getTokenLargestAccounts', mint), () =>
      // public mainnet RPC rate-limits this method per IP; fail fast (→ "unknown") instead of stalling the whole report
      rpc<{ value: { address: string; amount: string; decimals: number; uiAmountString: string }[] }>('getTokenLargestAccounts', [mint, { commitment: 'confirmed' }], {
        ttlMs: 300_000,
        retries: 1,
      }),
    );
  },

  /** All token accounts of a mint via getProgramAccounts (memcmp mint @0), sliced to owner(32..64) + amount(64..72). */
  getHolderAccounts(mint: string, program: string) {
    const label = 'Solana RPC · getProgramAccounts (all token accounts of this mint)';
    return wrap(rpcSource('getProgramAccounts', mint, label), async () => {
      const filters: unknown[] = [{ memcmp: { offset: 0, bytes: mint } }];
      if (program === TOKEN_PROGRAM) filters.push({ dataSize: 165 });
      const r = await rpc<{ pubkey: string; account: { data: [string, string] } }[]>(
        'getProgramAccounts',
        [program, { encoding: 'base64', commitment: 'confirmed', dataSlice: { offset: 32, length: 40 }, filters }],
        { ttlMs: 120_000, retries: 1 },
      );
      return r.map((a) => {
        const buf = Buffer.from(a.account.data[0], 'base64');
        return { address: a.pubkey, owner: buf.length >= 32 ? new PublicKey(buf.subarray(0, 32)).toBase58() : null, amountRaw: buf.length >= 40 ? buf.readBigUInt64LE(32).toString() : '0' };
      });
    });
  },

  getBalance(owner: string) {
    return wrap(rpcSource('getBalance', owner), () => rpc<{ value: number }>('getBalance', [owner, { commitment: 'confirmed' }]));
  },

  /** All SPL token accounts (classic + Token-2022) owned by a wallet. */
  async getTokenAccountsByOwner(owner: string): Promise<Fetched<TokenHolding[]>> {
    const source = rpcSource('getTokenAccountsByOwner', owner, 'Solana RPC · getTokenAccountsByOwner (Token + Token-2022, jsonParsed)');
    return wrap(source, async () => {
      const out: TokenHolding[] = [];
      for (const programId of [TOKEN_PROGRAM, TOKEN_2022_PROGRAM]) {
        const r = await rpc<{ value: { pubkey: string; account: { data: { parsed: { info: any } } } }[] }>(
          'getTokenAccountsByOwner',
          [owner, { programId }, { encoding: 'jsonParsed', commitment: 'confirmed' }],
          { ttlMs: 30_000 },
        );
        for (const a of r.value) {
          const info = a.account.data.parsed.info;
          out.push({
            account: a.pubkey,
            mint: info.mint,
            program: programId === TOKEN_2022_PROGRAM ? 'spl-token-2022' : 'spl-token',
            amountRaw: info.tokenAmount.amount,
            decimals: info.tokenAmount.decimals,
            uiAmount: Number(info.tokenAmount.uiAmountString ?? info.tokenAmount.uiAmount ?? 0),
            state: info.state,
          });
        }
      }
      return out;
    });
  },

  /** simulateTransaction with sigVerify:false + replaceRecentBlockhash:true. NEVER sends. */
  simulate(txBase64: string, wallet: string, accounts: string[]) {
    return wrap(rpcSource('simulateTransaction', wallet, `Solana RPC · simulateTransaction (sigVerify:false, never sent) via ${rpcLabel(getConfig().rpcUrl)}`), () =>
      rpc<SimulationValue & { context?: unknown }>('simulateTransaction', [
        txBase64,
        {
          encoding: 'base64',
          sigVerify: false,
          replaceRecentBlockhash: true,
          commitment: 'confirmed',
          accounts: accounts.length ? { encoding: 'jsonParsed', addresses: accounts } : undefined,
        },
      ]).then((r: any) => r.value as SimulationValue),
    );
  },
};

export interface TokenHolding {
  account: string;
  mint: string;
  program: 'spl-token' | 'spl-token-2022';
  amountRaw: string;
  decimals: number;
  uiAmount: number;
  state?: string;
}

export interface SimulationValue {
  err: unknown;
  logs: string[] | null;
  unitsConsumed?: number;
  accounts?: (null | { lamports: number; owner: string; data: any })[] | null;
}

/** Associated token account address for (owner, mint, tokenProgram). */
export function ata(owner: string, mint: string, tokenProgram = TOKEN_PROGRAM): string {
  const [addr] = PublicKey.findProgramAddressSync(
    [new PublicKey(owner).toBuffer(), new PublicKey(tokenProgram).toBuffer(), new PublicKey(mint).toBuffer()],
    new PublicKey(ATA_PROGRAM),
  );
  return addr.toBase58();
}
