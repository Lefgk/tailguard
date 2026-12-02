/** Debug helper: builds a Jupiter swap for a wallet and prints raw simulateTransaction account post-states. Never signs/sends. */
import { jup } from '../src/core/jupiter';
import { ata, sol, WSOL } from '../src/core/solana';

const [wallet, outMint = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', amount = '1000000000'] = process.argv.slice(2);
const q = await jup.quote(WSOL, outMint, amount, 100);
const tx = await jup.swapTx(q.data, wallet);
const outAta = ata(wallet, outMint);
const sim = await sol.simulate(tx.data.swapTransaction, wallet, [wallet, outAta]);
console.log('err', JSON.stringify(sim.data.err), 'units', sim.data.unitsConsumed);
console.log('ata', outAta);
console.log(JSON.stringify(sim.data.accounts, null, 1).slice(0, 1500));
console.log((sim.data.logs ?? []).slice(0, 60).join('\n'));
