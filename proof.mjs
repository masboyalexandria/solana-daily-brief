import { computeMovers, poolWatch, liquidityLeaders, buildBrief, xThread } from './brief.js';
import { writeFileSync, mkdirSync } from 'node:fs';

const CG = 'https://api.coingecko.com/api/v3';
const GT = 'https://api.geckoterminal.com/api/v2';
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); };
const [markets, solPrice, newPoolsJson, topPoolsJson] = await Promise.all([
  get(`${CG}/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=24h,7d`),
  get(`${CG}/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true`),
  get(`${GT}/networks/solana/new_pools?page=1`),
  get(`${GT}/networks/solana/pools?sort=h24_volume_usd_desc&page=1`),
]);
const movers = computeMovers(markets, { count: 5 });
const newPools = poolWatch(newPoolsJson.data.slice(0, 10));
const leaders = liquidityLeaders(topPoolsJson.data, 5);
const sol = { price: solPrice.solana?.usd, change24h: solPrice.solana?.usd_24h_change };
const date = new Date().toISOString().slice(0, 10);
const brief = buildBrief({ date, sol, movers, newPools, leaders });
mkdirSync('docs', { recursive: true });
writeFileSync('docs/sample-brief.md', brief);
writeFileSync('docs/live-proof.json', JSON.stringify({ date, sol, eligible: movers.eligibleCount, total: movers.totalCount, gainers: movers.gainers.map(c => ({ name: c.name, chg: c.price_change_percentage_24h })), losers: movers.losers.map(c => ({ name: c.name, chg: c.price_change_percentage_24h })), newPools: newPools.slice(0, 3), leaders: leaders.slice(0, 3), thread: xThread({ date, sol, movers, newPools, leaders }) }, null, 2));
console.log(brief.split('\n').slice(0, 22).join('\n'));
