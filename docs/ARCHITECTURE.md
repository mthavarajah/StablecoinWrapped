# Architecture

```
browser ── GET /api/wrap?address&year&tz ──▶ route (zod, rate limit, cache lookup)
                                              │
              ┌───────────────┬───────────────┼────────────────┐
              ▼               ▼               ▼                ▼
        Alchemy (5 EVM)   Helius (SOL)   TronGrid (TRX)   ENS (Alchemy)
              └───────────────┴───────┬───────┘
                                      ▼
                      DefiLlama daily native prices (fees only)
                                      ▼
                     lib/stats.ts → WrapResult → Redis (24 h)
                                      ▼
                 NDJSON stream: progress events …, then result
```

## Providers

| Chain | Transfers | Fees |
|---|---|---|
| Ethereum, Base, Arbitrum, Optimism, Polygon | `alchemy_getAssetTransfers` from + to, newest first, `pageKey` until 10k | batched `eth_getTransactionReceipt` (50/batch); `gasUsed × effectiveGasPrice + l1Fee`; only receipts whose `from` is the wallet |
| Solana | Helius `getTransactionsForAddress` (full, 100/page, `blockTime` window, `tokenAccounts: balanceChanged`); transfers from pre/post token balances | `meta.fee` when the wallet is the first signer |
| Tron | `/v1/accounts/{a}/transactions/trc20` per tracked contract, `fingerprint` pagination | `/v1/accounts/{a}/transactions?only_from=true` (200/page): `max(ret.fee, net_fee + energy_fee)` |

Year boundaries for EVM are found by interpolation + binary search on `eth_getBlockByNumber`; results are
cached forever (`block:{chain}:{ts}`). All HTTP goes through `lib/providers/http.ts`: 15 s timeout, 3 retries
with jittered exponential backoff on 429/5xx, at most 8 concurrent requests per provider.

## Prices

DefiLlama `GET https://coins.llama.fi/batchHistorical?coins={...}&searchWidth=6h` (POST returns 404).
One point per (coin, UTC day) at noon; past days cached forever as `price:{coin}:{day}`.

Checked on 2026-12-14 — all four ids resolve:

| id | symbol returned | sample (2026-01-01 12:00 UTC) |
|---|---|---|
| `coingecko:ethereum` | ETH | $2,984.87 |
| `coingecko:polygon-ecosystem-token` | POL | $0.0998 |
| `coingecko:solana` | SOL | $124.89 |
| `coingecko:tron` | TRX | $0.2843 |

## Seed data

`data/tokens.json` rows carry the issuer-doc or explorer URL they were copied from, and
`npm run verify-seed` checks every EVM/Solana row's decimals on-chain through public RPCs.
`data/labels.json` rows are Etherscan public name tags or official deployment docs.
ENS registry: `0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e` (https://docs.ens.domains/learn/deployments).
