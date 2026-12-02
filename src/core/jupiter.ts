/** Jupiter Swap API (lite-api.jup.ag, keyless). Builds unsigned transactions only — TailGuard never signs or sends. */
import { getConfig } from './config';
import { fetchJson, setHostSpacing, errMsg, HttpError } from './http';
import { SourceError, type Fetched, type Source } from './types';

export interface JupQuote {
  inputMint: string;
  inAmount: string;
  outputMint: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  slippageBps: number;
  priceImpactPct: string;
  routePlan: { swapInfo: { ammKey: string; label?: string; inputMint: string; outputMint: string; inAmount: string; outAmount: string }; percent: number }[];
  contextSlot?: number;
  swapUsdValue?: string;
}

function headers(): Record<string, string> {
  const k = getConfig().jupiterKey;
  return k ? { 'x-api-key': k } : {};
}

export const jup = {
  async quote(inputMint: string, outputMint: string, amountRaw: string, slippageBps = 50, fresh = false): Promise<Fetched<JupQuote>> {
    const base = getConfig().jupiterBase;
    setHostSpacing(new URL(base).host, 600);
    const url = `${base}/quote?inputMint=${inputMint}&outputMint=${outputMint}&amount=${amountRaw}&slippageBps=${slippageBps}&swapMode=ExactIn`;
    const source: Source = { kind: 'jupiter', label: 'Jupiter · swap quote', url };
    try {
      const data = await fetchJson<JupQuote & { error?: string }>(url, { headers: headers(), ttlMs: fresh ? 0 : 10_000, retries: 2 });
      if ((data as any).error) throw new Error((data as any).error);
      return { data, source };
    } catch (e) {
      let msg = errMsg(e);
      if (e instanceof HttpError && e.body) {
        try {
          const b = JSON.parse(e.body);
          msg = b.error || b.errorCode || msg;
        } catch {}
      }
      throw new SourceError(`Jupiter quote: ${msg}`, source, e instanceof HttpError ? e.status : undefined);
    }
  },

  /** POST /swap → unsigned base64 VersionedTransaction for `userPublicKey`. */
  async swapTx(quote: JupQuote, userPublicKey: string): Promise<Fetched<{ swapTransaction: string; lastValidBlockHeight?: number; simulationError?: unknown }>> {
    const base = getConfig().jupiterBase;
    const url = `${base}/swap`;
    const source: Source = { kind: 'jupiter', label: 'Jupiter · build swap transaction (unsigned)', url };
    try {
      const data = await fetchJson<any>(url, {
        method: 'POST',
        headers: headers(),
        body: { quoteResponse: quote, userPublicKey, wrapAndUnwrapSol: true, dynamicComputeUnitLimit: true },
        retries: 2,
      });
      if (!data?.swapTransaction) throw new Error(data?.error || 'no swapTransaction in response');
      return { data, source };
    } catch (e) {
      let msg = errMsg(e);
      if (e instanceof HttpError && e.body) {
        try {
          const b = JSON.parse(e.body);
          msg = b.error || b.errorCode || msg;
        } catch {}
      }
      throw new SourceError(`Jupiter swap build: ${msg}`, source);
    }
  },
};
