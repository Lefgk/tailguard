/**
 * Finds a large, public wallet to use for read-only demos: the owner of the largest USDC token account
 * (via getTokenLargestAccounts + getAccountInfo). Prints the owner address and its SOL balance.
 */
import { loadEnv } from '../src/core/config';
import { rpc, sol } from '../src/core/solana';

loadEnv();
const USDC = process.argv[2] ?? 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const la = await sol.getTokenLargestAccounts(USDC);
const top = la.data.value.slice(0, 8);
const infos = await rpc<{ value: any[] }>('getMultipleAccounts', [top.map((a) => a.address), { encoding: 'jsonParsed' }]);
for (const [i, a] of top.entries()) {
  const owner = infos.value[i]?.data?.parsed?.info?.owner;
  const bal = owner ? (await sol.getBalance(owner)).data.value / 1e9 : null;
  console.log(`${a.uiAmountString.padStart(20)} USDC  account ${a.address}  owner ${owner}  SOL ${bal}`);
}
