# Solana Daily Brief — today's Solana market, sourced

**One line:** a daily Solana market recap generated live from CoinGecko market data and CoinGecko onchain pool data — liquidity-filtered movers, a new-pool risk watch, and liquidity leaders, exportable as Markdown, an X thread, or an embeddable snippet.

- **Live app:** https://masboyalexandria.github.io/solana-daily-brief/
- **Demo video:** https://youtu.be/lGgw8Ne0bDY

![Today's movers](docs/movers.png)

A real generated brief is in [`docs/sample-brief.md`](docs/sample-brief.md).

## Why this exists
Solana's long tail moves faster than anyone can read raw feeds. Most "daily recap" content either copies a gainers list full of illiquid wash-traded names or invents narrative the numbers don't support. Solana Daily Brief takes the opposite approach:

- **Filters before headlines.** Stablecoins are excluded and movers must clear ≥$50k 24h volume and ≥$100k market cap; the brief states how many coins passed (e.g. 79 of 100).
- **Risk flags on new pools.** Every new pool is tagged for age, thin/deep liquidity and buy/sell flow imbalance — the three things that decide whether a move is real.
- **Every number traces to a source field.** Prices, volumes, reserves and transaction counts come straight from CoinGecko responses; the UI names the endpoint under each card.
- **Publishable in one click.** Copy a Markdown brief for a newsletter, an X thread (each post ≤280 chars), or an HTML embed with a live sparkline for writers.

## How CoinGecko API is used
CoinGecko data is the product's core:

| Endpoint | Used for |
|---|---|
| `GET /coins/markets?category=solana-ecosystem&sparkline=true&price_change_percentage=24h,7d` | Movers universe, prices, volumes, market caps, 7-day sparklines |
| `GET /simple/price?ids=solana&include_24hr_change=true` | SOL snapshot line |
| `GET /onchain/networks/solana/new_pools` | New-pool watch (age, reserve, buy/sell flow) |
| `GET /onchain/networks/solana/pools?sort=h24_volume_usd_desc` | Liquidity leaders |

Onchain calls use the CoinGecko onchain API when a key is saved, with the keyless GeckoTerminal public tier (the same CoinGecko onchain dataset) as fallback so the page works for every visitor. Data is attributed to CoinGecko in the UI, the exports and the embed snippet.

## How Solana is used
The brief is entirely about Solana: the CoinGecko `solana-ecosystem` category for market movers, and Solana DEX pools (Raydium, Orca, Meteora, PumpSwap, pump.fun…) for the pool watch and liquidity leaders. Read-only; no wallet needed.

## Run it
No build step, no dependencies.

```bash
npx serve .
# or
python3 -m http.server 8000
```

The first screen is today's brief: SOL snapshot, gainers/losers with sparklines, new-pool watch and liquidity leaders.

## Tests
```bash
node --test test/brief.test.mjs
```
6 tests cover mover filtering (stablecoin + liquidity exclusion), pool risk flags, liquidity ranking, brief generation, the 280-character X-thread constraint and sparkline rendering.

## Honesty notes
- Category membership is CoinGecko's `solana-ecosystem` classification.
- A 24h mover list is a starting point for reading, not a recommendation. The brief says "not financial advice" in every export.
- New-pool flags describe current depth and flow; they do not certify safety.

## Built for
CoinGecko × Superteam **Long Tail** hackathon — Analytics, Data & Media track. Built during the hackathon window (from 1 Dec 2026).

Data by [CoinGecko](https://www.coingecko.com/en/api).
