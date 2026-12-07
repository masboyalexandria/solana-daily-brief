import { computeMovers, poolWatch, liquidityLeaders, buildBrief, xThread, sparklineSvg } from './brief.js';

const $ = (id) => document.getElementById(id);
const CG = 'https://api.coingecko.com/api/v3';
const GT = 'https://api.geckoterminal.com/api/v2'; // CoinGecko onchain dataset, keyless tier
let state = null;

const usd = (n) => n == null || !isFinite(n) ? '—' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });
const pct = (n) => n == null || !isFinite(n) ? '—' : (n >= 0 ? '+' : '') + Number(n).toFixed(1) + '%';
const price = (n) => n == null || !isFinite(n) ? '—' : (n >= 1 ? '$' + n.toFixed(2) : '$' + n.toPrecision(3));

async function getJson(url) {
  const key = localStorage.getItem('cg_api_key');
  const headers = { accept: 'application/json' };
  if (key && url.startsWith(CG)) headers['x-cg-demo-api-key'] = key;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} on ${url.split('?')[0]}`);
  return res.json();
}

function coinCard(c) {
  const spark = c.sparkline_in_7d?.price ? sparklineSvg(c.sparkline_in_7d.price.slice(-48)) : '';
  return `<div class="coin"><b>${c.name}</b> <span class="small">${c.symbol.toUpperCase()}</span><br>
    <span class="${c.price_change_percentage_24h >= 0 ? 'pos' : 'neg'}" style="font-size:20px;font-weight:800">${pct(c.price_change_percentage_24h)}</span>
    <span class="small">24h · 7d ${pct(c.price_change_percentage_7d_in_currency)}</span><br>
    <span class="small">${price(c.current_price)} · vol ${usd(c.total_volume)} · mcap ${usd(c.market_cap)}</span><br>${spark}
    <div class="small">7-day sparkline · source: CoinGecko /coins/markets</div></div>`;
}

async function load() {
  const [markets, solPrice, newPoolsJson, topPoolsJson] = await Promise.all([
    getJson(`${CG}/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=24h,7d`),
    getJson(`${CG}/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true`),
    getJson(`${GT}/networks/solana/new_pools?page=1`),
    getJson(`${GT}/networks/solana/pools?sort=h24_volume_usd_desc&page=1`),
  ]);
  const movers = computeMovers(markets, { count: 5 });
  const newPools = poolWatch(newPoolsJson.data.slice(0, 10));
  const leaders = liquidityLeaders(topPoolsJson.data, 5);
  const sol = { price: solPrice.solana?.usd, change24h: solPrice.solana?.usd_24h_change };
  const date = new Date().toISOString().slice(0, 10);
  state = { date, sol, movers, newPools, leaders };

  $('snapshot').innerHTML = `<b>SOL ${price(sol.price)}</b> <span class="${sol.change24h >= 0 ? 'pos' : 'neg'}">${pct(sol.change24h)} 24h</span>
    <span class="small">· ${movers.eligibleCount} of ${movers.totalCount} Solana-ecosystem coins passed the liquidity filters · generated ${new Date().toUTCString()}</span>`;
  $('gainers').innerHTML = movers.gainers.map(coinCard).join('');
  $('losers').innerHTML = movers.losers.map(coinCard).join('');
  $('newPools').innerHTML = '<tr><th>Pool</th><th>DEX</th><th>Liquidity</th><th>24h vol</th><th>24h</th><th>Age</th><th>Flags</th></tr>' +
    newPools.map(p => `<tr><td>${p.name}</td><td>${p.dex}</td><td>${usd(p.reserveUsd)}</td><td>${usd(p.volumeH24)}</td><td class="${p.changeH24 >= 0 ? 'pos' : 'neg'}">${pct(p.changeH24)}</td><td>${p.ageHours}h</td><td>${p.flags.map(f => `<span class="flag">${f}</span>`).join('')}</td></tr>`).join('');
  $('leaders').innerHTML = '<tr><th>Pool</th><th>DEX</th><th>Reserve</th><th>24h vol</th><th>24h</th></tr>' +
    leaders.map(p => `<tr><td>${p.name}</td><td>${p.dex}</td><td>${usd(p.reserveUsd)}</td><td>${usd(p.volumeH24)}</td><td class="${p.changeH24 >= 0 ? 'pos' : 'neg'}">${pct(p.changeH24)}</td></tr>`).join('');
  $('out').textContent = buildBrief(state);
}

async function copyText(text, btn) {
  await navigator.clipboard.writeText(text);
  const old = btn.textContent; btn.textContent = 'Copied ✓'; setTimeout(() => btn.textContent = old, 1600);
}
$('mdBtn').onclick = (e) => state && copyText(buildBrief(state), e.target);
$('xBtn').onclick = (e) => state && copyText(xThread(state).join('\n\n---\n\n'), e.target);
$('embedBtn').onclick = (e) => {
  if (!state) return;
  const g = state.movers.gainers[0];
  const spark = g?.sparkline_in_7d?.price ? sparklineSvg(g.sparkline_in_7d.price.slice(-48)) : '';
  copyText(`<!-- Solana Daily Brief embed · data by CoinGecko -->\n<div style="font-family:system-ui"><b>Solana Daily Brief — ${state.date}</b><br>SOL ${price(state.sol.price)} (${pct(state.sol.change24h)} 24h)${g ? `<br>Top gainer: ${g.name} ${pct(g.price_change_percentage_24h)}` : ''}<br>${spark}<br><small>Data by CoinGecko · not financial advice</small></div>`, e.target);
};

load().catch(e => { $('snapshot').innerHTML = `<span class="small">Could not load: ${e.message}. Public rate limits can bite — retry in a few seconds.</span>`; });
