/** Lists the latest Solana pools from CoinGecko onchain `new_pools` (handy for picking a fresh token to test). */
import { cg, includedToken } from '../src/core/coingecko';
import { loadEnv } from '../src/core/config';

loadEnv();
const r = await cg.newPools();
console.log(`source: ${r.source.url}`);
for (const p of r.data.data.slice(0, 20)) {
  const base = includedToken(r.data, p.relationships.base_token.data.id);
  console.log(
    [p.attributes.name.slice(0, 24).padEnd(24), (base?.attributes.address ?? p.relationships.base_token.data.id).padEnd(44), `$${Number(p.attributes.reserve_in_usd ?? 0).toFixed(0)}`.padStart(9), p.relationships.dex?.data.id ?? '', p.attributes.pool_created_at].join('  '),
  );
}
