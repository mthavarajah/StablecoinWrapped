# Stablecoin Wrapped

**Your year in stablecoins, wrapped.** Paste any wallet (EVM, Solana or Tron) and get a Spotify-Wrapped-style
story of its USDC, USDT, PYUSD, DAI and other stablecoin activity, then a full dashboard you can share.

**Live:** https://stablecoin-wrapped.vercel.app

![Stablecoin Wrapped dashboard](docs/screenshots/app-1280-dashboard.png)

[![CI](https://github.com/mthavarajah/StablecoinWrapped/actions/workflows/ci.yml/badge.svg)](https://github.com/mthavarajah/StablecoinWrapped/actions/workflows/ci.yml)

## What it does

- **Reads a whole year of stablecoin transfers** for an `0x…` address, `name.eth`, Tron `T…` or Solana address,
  across Ethereum, Base, Arbitrum, Optimism, Polygon, Solana and Tron.
- **Tells it as a story:** ten full-screen slides (total moved, top coin, chain personality, fees, biggest
  day, top counterparties, habits, archetype, share card) that auto-advance and respond to tap and keyboard.
- **Lands on a bento dashboard** with every stat: monthly volume, a 365-day heatmap, time-of-day habits,
  top counterparties and the five largest transfers.
- **Links everything:** every address and transaction opens on the right block explorer for its chain.
- **Shares cleanly:** copy a summary or link, download a PNG card, and shared links unfurl with an Open Graph image.

| Story | Share card |
|---|---|
| <img src="docs/screenshots/app-390-slide04.png" width="260" alt="Chain personality slide"> | <img src="docs/screenshots/og-card.png" width="460" alt="Share card"> |

## How it works

```mermaid
flowchart LR
  B[Browser] -- "GET /api/wrap?address&year&tz" --> API["/api/wrap (Next.js route)"]
  API -- cache hit --> R[(Upstash Redis)]
  API --> A[Alchemy<br/>5 EVM chains]
  API --> H[Helius<br/>Solana]
  API --> T[TronGrid<br/>Tron]
  A & H & T --> P[DefiLlama<br/>daily native prices for fees]
  P --> S[lib/stats.ts<br/>WrapResult]
  S --> R
  S -- "NDJSON stream: progress… then result" --> B
```

Each chain is queried in parallel and reported as it finishes, so the loading screen lights up chain by chain.
A chain that fails is left out rather than failing the wrap. Stablecoins are valued at $1; fees are the actual
on-chain fees the wallet paid, converted at the day's native-token price. Results are cached for 24 hours.
More detail in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DECISIONS.md](docs/DECISIONS.md).

## Local setup

```bash
cp .env.example .env.local   # add ALCHEMY_API_KEY, HELIUS_API_KEY, TRONGRID_API_KEY for real data
npm i
WRAP_FIXTURE=1 npm run dev   # full UI on the sample wrap, no keys needed
```

| Command | What it does |
|---|---|
| `npm run dev` | dev server on real data (needs keys) |
| `npm run probe -- <address>` | prints transfers and fees per chain for a wallet |
| `npm run check` | lint, typecheck, unit tests with coverage, Playwright smoke test |
| `npm run verify-seed` | checks every token contract's decimals on-chain |

Without Redis variables the cache falls back to memory and rate limiting is off.

## Tech stack

Next.js (App Router) · React · TypeScript · plain CSS Modules · `next/og` · zod · Upstash Redis + Ratelimit ·
Vitest · Playwright · GitHub Actions · Vercel.

## Data sources

- [Alchemy](https://www.alchemy.com/docs/reference/alchemy-getassettransfers): `alchemy_getAssetTransfers`, receipts, ENS
- [Helius](https://www.helius.dev/docs/rpc/gettransactionsforaddress): `getTransactionsForAddress`
- [TronGrid](https://developers.tron.network/reference/get-trc20-transaction-info-by-account-address): TRC-20 transfers and account transactions
- [DefiLlama Coins API](https://api-docs.defillama.com/): historical ETH, POL, SOL and TRX prices
- Token contracts: [`data/tokens.json`](data/tokens.json), with each row's issuer or explorer source URL
- Entity labels: [`data/labels.json`](data/labels.json), from Etherscan public name tags and official deployment docs

## License

[MIT](LICENSE)
