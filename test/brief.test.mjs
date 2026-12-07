import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeMovers, poolWatch, liquidityLeaders, buildBrief, xThread, sparklineSvg } from '../brief.js';

const coin = (id, chg, vol = 100000, mcap = 500000) => ({ id, name: id, symbol: id.slice(0, 4), current_price: 1.5, price_change_percentage_24h: chg, total_volume: vol, market_cap: mcap });

test('movers exclude stablecoins and illiquid coins', () => {
  const coins = [coin('tether', 0.1), coin('alpha', 25), coin('beta', -18), coin('gamma', 90, 1000), coin('delta', 5)];
  const m = computeMovers(coins, { count: 2 });
  assert.equal(m.gainers[0].id, 'alpha');
  assert.equal(m.losers[0].id, 'beta');
  assert.equal(m.eligibleCount, 3);
});

test('poolWatch flags thin and new pools', () => {
  const pools = [{ attributes: { name: 'NEW / SOL', address: 'abc', pool_created_at: new Date(Date.now() - 3600000).toISOString(), reserve_in_usd: '5000', volume_usd: { h24: '9000' }, price_change_percentage: { h24: '40' }, transactions: { h24: { buys: 80, sells: 20 } } }, relationships: { dex: { data: { id: 'raydium' } } } }];
  const w = poolWatch(pools);
  assert.ok(w[0].flags.some(f => f.startsWith('new')));
  assert.ok(w[0].flags.some(f => f.startsWith('thin')));
  assert.ok(w[0].flags.some(f => f.startsWith('buy-heavy')));
  assert.equal(w[0].buyRatio, 0.8);
});

test('liquidityLeaders sorts by reserve desc', () => {
  const mk = (name, res) => ({ attributes: { name, address: name, pool_created_at: '2024-01-01T00:00:00Z', reserve_in_usd: String(res), volume_usd: { h24: '1' }, price_change_percentage: { h24: '1' }, transactions: { h24: { buys: 1, sells: 1 } } }, relationships: { dex: { data: { id: 'orca' } } } });
  const leaders = liquidityLeaders([mk('a', 100), mk('b', 9999), mk('c', 500)], 2);
  assert.deepEqual(leaders.map(l => l.name), ['b', 'c']);
});

test('brief contains sourced sections and no invented coins', () => {
  const movers = computeMovers([coin('alpha', 25), coin('beta', -18)], { count: 1 });
  const brief = buildBrief({ date: '2026-12-08', sol: { price: 60.5, change24h: 2.1 }, movers, newPools: [], leaders: [] });
  assert.match(brief, /Solana Daily Brief — 2026-12-08/);
  assert.match(brief, /alpha/);
  assert.match(brief, /Data by CoinGecko/);
  assert.doesNotMatch(brief, /tether/i);
});

test('xThread posts respect 280 chars', () => {
  const movers = computeMovers([coin('alpha', 25), coin('beta', -18)], { count: 1 });
  const posts = xThread({ date: '2026-12-08', sol: { price: 60.5, change24h: 2.1 }, movers, newPools: [], leaders: [] });
  assert.ok(posts.length >= 3);
  posts.forEach(p => assert.ok(p.length <= 280));
});

test('sparklineSvg renders polyline and colors direction', () => {
  const up = sparklineSvg([1, 2, 3, 4]);
  assert.match(up, /polyline/);
  assert.match(up, /#37d99a/);
  const down = sparklineSvg([4, 3, 2, 1]);
  assert.match(down, /#ff6b6b/);
  assert.equal(sparklineSvg([1]), '');
});
