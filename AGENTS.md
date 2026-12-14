# AGENTS.md — Stablecoin Wrapped

> **Stablecoin Wrapped** turns any wallet's year of stablecoin activity into a Spotify-Wrapped-style
> story, then a full dashboard. Paste an address (EVM, Solana or Tron), watch 10 bold full-screen
> slides, land on a bento dashboard with every stat, and share it.
>
> Stack: Next.js on Vercel · Alchemy (EVM) · Helius (Solana) · TronGrid (Tron) · DefiLlama (prices) ·
> Upstash Redis (cache + rate limit). Repo: `stablecoin-wrapped`.

This file is the single source of truth for any coding agent working in this repo. Read it fully before
writing code. Work through the phases **in order**, commit and push at the end of each one, and do not skip
acceptance criteria.

---

## 0. Ground rules

1. **The design is fixed.** `docs/design-reference.html` is the approved design. Open it in a browser and
   match it: colours, fonts, sizes, radii, spacing, animation timings and copy patterns. Port its CSS
   rather than redesigning. Section 7 restates the essentials. If this file and the reference disagree on
   *look*, the reference wins; on *behaviour or data*, this file wins.
2. **No fine print in the UI.** No disclaimers, captions, "sample data" notes, "estimate" footnotes, helper
   sentences under charts, or "powered by" lines. Every visible line is a title, a number, a label, a
   button or story copy. The only extra text allowed is error and empty states (§7.6).
3. **No wallet-health / risk / sanctions features** and **no bank-wire or fee-comparison estimates.** Fees
   shown are only actual on-chain fees the wallet paid.
4. **Every address and transaction shown in the UI is a hyperlink** to the correct block explorer for its
   chain (§6.6), opening in a new tab (`target="_blank" rel="noopener noreferrer"`).
5. **Never invent data.** Token contract addresses and entity labels must come from a cited public source
   (issuer docs, verified explorer pages). Put the source URL next to each entry in the seed files. If a
   value can't be verified, leave it out.
6. **Never commit secrets.** API keys live in `.env.local` locally and in Vercel project env vars in
   production. Commit `.env.example` with placeholders only.
7. **Conventional Commits** (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `ci:`). Push to GitHub at the end
   of every phase.
8. **Stop and ask the human** when: `gh auth status` fails, an API key is needed, a paid plan or paid
   resource would be created, or you want to change the stack.
9. TypeScript `strict: true`. No `any` in `lib/`. ESLint + Prettier clean.

---

## 1. Product scope

### User flow
1. **Landing** (`/`): headline, address input, "Wrap my year" button, chain chips, fanned preview cards.
2. Submit → navigate to **`/w/[address]`** (optionally `?year=2026`). Shareable URL.
3. **Loading screen** while data is fetched: chain chips light up one by one as each chain finishes
   (streamed progress, §5.3).
4. **Story**: 10 full-screen slides that auto-advance (§7.3).
5. **Dashboard**: after the last slide ("See full dashboard"), or ✕ / Esc at any time (§7.4).
6. Dashboard buttons: **Replay story**, **Copy summary**, **Copy link**, **Download image**, **Wrap another wallet**.
7. Shared links (`/w/[address]`) unfurl with a generated share-card image (Open Graph, §5.5).

### Supported input
| Input | Detection | Chains queried |
|---|---|---|
| `0x` + 40 hex chars | regex `^0x[a-fA-F0-9]{40}$` | Ethereum, Base, Arbitrum, Optimism, Polygon (in parallel) |
| `name.eth` | ends with `.eth` | resolve via Alchemy on Ethereum mainnet → then as above |
| Tron | `^T[1-9A-HJ-NP-Za-km-z]{33}$` | Tron |
| Solana | base58, decodes to exactly 32 bytes (use `bs58`) | Solana |

Normalize EVM addresses to lowercase for caching and to EIP-55 checksum for display.

### Stablecoins tracked
USDC, USDT, DAI, USDS, PYUSD, RLUSD, FDUSD, USDe, on each chain where they exist. The list lives in
`data/tokens.json`: `{chain, symbol, address, decimals, source}`. Every contract address and mint must be
copied from the issuer's official docs or the verified explorer token page, with that URL in `source`.

### Time window
Calendar year, default `2026`, from Jan 1 00:00 to Dec 31 23:59:59 in the **viewer's timezone**. The
browser sends `tz` (IANA name) with the request. Day and hour stats use that timezone.

### Valuation
All tracked stablecoins are valued at **$1.00 per token** (par). Fees are paid in native gas tokens
(ETH, POL, SOL, TRX) and are converted to USD at the **daily historical price** of the transaction day,
from DefiLlama (§4.4).

---

## 2. Tech stack (fixed)

| Layer | Choice |
|---|---|
| Framework | Next.js (latest stable, App Router), React, TypeScript |
| Styling | Plain CSS: `app/globals.css` + CSS Modules ported from the reference. **No Tailwind, no UI kit.** |
| Fonts | `next/font/google`: **Archivo** (500, 700, 800, 900) and **Inter** (400, 500, 600) |
| EVM data | Alchemy: `alchemy_getAssetTransfers`, JSON-RPC `eth_getTransactionReceipt`, ENS resolution |
| Solana data | Helius: `getTransactionsForAddress` (parsed, with token balance changes) |
| Tron data | TronGrid v1: `/v1/accounts/{address}/transactions/trc20`, `/wallet/gettransactioninfobyid` |
| Prices | DefiLlama Coins API `https://coins.llama.fi` (`/batchHistorical`), free, no key |
| Cache + rate limit | Upstash Redis via the Vercel Marketplace integration (`@upstash/redis`, `@upstash/ratelimit`) |
| Share image | `next/og` `ImageResponse` |
| Validation | `zod` |
| Tests | Vitest (unit), Playwright (one smoke test against fixture mode) |
| CI | GitHub Actions |
| Hosting | Vercel (GitHub integration, auto-deploy on push to `main`) |

---

## 3. Repository layout

```
stablecoin-wrapped/
├── AGENTS.md
├── README.md
├── LICENSE                         # MIT
├── .env.example
├── .gitignore
├── docs/
│   ├── design-reference.html       # approved design: do not edit
│   ├── ARCHITECTURE.md
│   └── screenshots/
├── data/
│   ├── tokens.json                 # stablecoin contracts per chain (with sources)
│   └── labels.json                 # known entity addresses per chain (with sources)
├── fixtures/
│   └── wrap-sample.json            # a full WrapResult used by fixture mode and tests
├── app/
│   ├── layout.tsx                  # fonts, metadata, globals
│   ├── globals.css                 # tokens + base rules from the reference
│   ├── page.tsx                    # landing
│   ├── page.module.css
│   ├── w/[address]/
│   │   ├── page.tsx                # server: validates input, sets OG metadata, renders <WrapExperience/>
│   │   └── opengraph-image.tsx     # share card PNG
│   └── api/
│       ├── wrap/route.ts           # NDJSON stream: progress events then the result
│       └── og/route.tsx            # downloadable share card PNG (same renderer)
├── components/
│   ├── WrapExperience.tsx          # client: fetch/stream, loading → story → dashboard
│   ├── Loading.tsx
│   ├── story/
│   │   ├── Story.tsx               # frame, progress bars, tap zones, keyboard, pause
│   │   ├── Story.module.css
│   │   └── slides/                 # one file per slide (§7.3)
│   ├── dashboard/
│   │   ├── Dashboard.tsx
│   │   ├── Dashboard.module.css
│   │   └── tiles/                  # one file per tile (§7.4)
│   ├── ui/                         # Bar, HBar, Heatmap, HourBars, MonthBars, CountUp, ExplorerLink, Button
│   └── ShareCard.tsx               # shared JSX for OG + download image
├── lib/
│   ├── types.ts                    # Transfer, ChainId, WrapResult, ProgressEvent
│   ├── address.ts                  # detect + normalize + ENS
│   ├── chains.ts                   # chain registry (ids, names, colours, explorers, native token)
│   ├── explorers.ts                # addressUrl(chain, addr), txUrl(chain, hash)
│   ├── tokens.ts / labels.ts       # load + index seed data
│   ├── providers/
│   │   ├── alchemy.ts
│   │   ├── helius.ts
│   │   ├── trongrid.ts
│   │   └── http.ts                 # fetch with timeout, retry, backoff
│   ├── prices.ts                   # DefiLlama batch historical, daily granularity, memoized
│   ├── stats.ts                    # pure: Transfer[] + fees → WrapResult
│   ├── copy.ts                     # pure: WrapResult → story titles/subtitles
│   ├── archetype.ts                # pure: rules (§6.5)
│   ├── cache.ts                    # Redis get/set with TTL, key builder
│   ├── ratelimit.ts
│   └── format.ts                   # money, compact, dates, shortAddress
├── tests/
│   ├── unit/                       # address, stats, archetype, copy, explorers, providers (mocked)
│   └── e2e/smoke.spec.ts
├── playwright.config.ts
├── vitest.config.ts
└── .github/workflows/ci.yml
```

---

## 4. Data layer

### 4.1 Common types (`lib/types.ts`)
```ts
type ChainId = 'ethereum' | 'base' | 'arbitrum' | 'optimism' | 'polygon' | 'solana' | 'tron';

interface Transfer {
  chain: ChainId;
  hash: string;
  timestamp: number;          // unix seconds
  direction: 'in' | 'out' | 'self';
  token: string;              // symbol, e.g. 'USDC'
  amount: number;             // token units, decimals applied
  counterparty: string;       // the other address
}

interface FeePaid { chain: ChainId; hash: string; timestamp: number; native: number; usd: number; }
```

### 4.2 EVM (Alchemy), `lib/providers/alchemy.ts`
- Base URLs per chain: `https://{network}.g.alchemy.com/v2/{ALCHEMY_API_KEY}` with networks
  `eth-mainnet`, `base-mainnet`, `arb-mainnet`, `opt-mainnet`, `polygon-mainnet`.
- For each chain, make **two** paginated calls to `alchemy_getAssetTransfers`, one with `fromAddress` and one
  with `toAddress`, using:
  `category: ['erc20']`, `contractAddresses: <stablecoins for that chain>`, `withMetadata: true`,
  `excludeZeroValue: true`, `maxCount: '0x3e8'`, `fromBlock`/`toBlock` covering the year
  (find the boundary blocks with a binary search on `eth_getBlockByNumber` timestamps, cached in Redis forever).
- Follow `pageKey` until done or until the **cap of 10,000 transfers per chain** (keep the most recent).
- Timestamps come from `metadata.blockTimestamp`.
- **Fees**: for each unique tx hash where `direction` is `out` or `self` (the wallet sent it), batch
  `eth_getTransactionReceipt` (JSON-RPC batch of 50). Fee = `gasUsed × effectiveGasPrice`, plus `l1Fee`
  when present (OP-stack chains: Base, Optimism). Convert from wei.
- Run the five chains in parallel with `Promise.allSettled`. A chain that errors is reported in progress
  events and simply left out; it never fails the whole wrap.

### 4.3 Solana (Helius), `lib/providers/helius.ts`
- Use `getTransactionsForAddress` (full transactions, paginated, filtered to the year's time range).
- From each transaction's pre/post token balances, derive stablecoin `Transfer`s for the wallet's token
  accounts whose mint is in `data/tokens.json`. Counterparty = the owner on the other side of the balance change.
- Fee: `meta.fee` lamports when the wallet is the fee payer (first signer). Convert from lamports.
- Same 10,000-transfer cap.

### 4.4 Tron (TronGrid), `lib/providers/trongrid.ts`
- `GET /v1/accounts/{address}/transactions/trc20?only_confirmed=true&limit=200&min_timestamp=..&max_timestamp=..&contract_address=..`
  for each tracked TRC-20 stablecoin; paginate with `meta.fingerprint`.
- Header `TRON-PRO-API-KEY: {TRONGRID_API_KEY}`.
- Fee: for outgoing transfers, `POST /wallet/gettransactioninfobyid` → `fee` in sun. Convert from sun.
- Same 10,000-transfer cap.

### 4.5 Prices, `lib/prices.ts`
- Native token USD price per day for fee conversion only, using DefiLlama `POST /batchHistorical` with ids
  `coingecko:ethereum`, `coingecko:polygon-ecosystem-token`, `coingecko:solana`, `coingecko:tron`
  (verify each id resolves; record the check in `docs/ARCHITECTURE.md`).
- Request one price per distinct (token, day). Cache day prices in Redis with no expiry (past prices don't change).

### 4.6 Labels, `data/labels.json`
- `{chain, address, name, source}`: a curated list of well-known exchanges, bridges, DEX routers and
  payment processors. Only include entries verified on the chain's official explorer (public name tag) or
  in the project's official docs. Expect roughly 50 to 150 entries; quality over quantity.
- Unlabelled counterparties display as `shortAddress` (`0x91c4…e07a`), still hyperlinked.

### 4.7 HTTP helper, `lib/providers/http.ts`
Timeout 15 s per request, 3 retries with exponential backoff + jitter on 429/5xx, concurrency limit 8 per
provider (`p-limit`).

---

## 5. API

### 5.1 `GET /api/wrap?address=…&year=2026&tz=America/Toronto`
- Validate with zod. Invalid → `400 {error:'invalid_address'}`.
- Rate limit: 10 requests / minute / IP (sliding window). Exceeded → `429`.
- Cache key: `wrap:v1:{normalizedAddress}:{year}:{tz}`; TTL 24 h. Cache hit → return the result immediately (still as NDJSON with a single `result` line).
- `export const runtime = 'nodejs'`, `export const maxDuration = 60`. Check the limit allowed on the
  project's Vercel plan and lower it if needed. Design fetching so a 10,000-transfer wallet completes within it.

### 5.2 `WrapResult` (all computed server-side in `lib/stats.ts`)
```ts
interface WrapResult {
  address: string; displayAddress: string; ens?: string; year: number; tz: string;
  chains: ChainId[];                       // chains with ≥1 transfer
  primaryChain: ChainId;
  capped: boolean;                          // any chain hit the 10k cap
  totals: { moved: number; received: number; sent: number; transfers: number; sentTx: number;
            activeDays: number; avgTransfer: number; perDay: number };
  coins:  { symbol: string; usd: number; share: number }[];            // sorted desc, share 0–100 integers summing to 100
  chainSplit: { chain: ChainId; usd: number; share: number }[];        // same
  fees:   { total: number; byChain: { chain: ChainId; usd: number }[]; perTx: number };
  months: { month: number; usd: number }[];                            // 12 entries
  days:   { date: string; usd: number; level: 0|1|2|3|4 }[];           // every day of the year
  hours:  number[];                                                    // 24 transfer counts, viewer tz
  peakHour: number;
  biggestDay: { date: string; usd: number; top: TransferView };
  counterparties: { address: string; chain: ChainId; label?: string; usd: number }[];  // top 5 by usd
  largest: TransferView[];                                             // top 5 transfers by amount
  archetype: { id: string; name: string; description: string };
  copy: StoryCopy;                                                     // from lib/copy.ts (§6.4)
}
interface TransferView { chain: ChainId; hash: string; timestamp: number; token: string; amount: number;
                         direction: 'in'|'out'|'self'; counterparty: string; counterpartyLabel?: string }
```
Heatmap levels: 0 = no activity; 1–4 = quartiles of non-zero daily USD volume.

### 5.3 Streaming progress
Response `Content-Type: application/x-ndjson`. Lines:
```json
{"type":"progress","chain":"base","status":"started"}
{"type":"progress","chain":"base","status":"done","transfers":412}
{"type":"progress","chain":"polygon","status":"error"}
{"type":"result","data":{ ...WrapResult }}
```
or `{"type":"error","code":"no_activity"}` / `{"type":"error","code":"upstream"}`.
The client (`WrapExperience.tsx`) reads the stream with `response.body.getReader()` and lights up chain chips as `done` events arrive.

### 5.4 Fixture mode
If `WRAP_FIXTURE=1`, `/api/wrap` streams fake progress events (~150 ms apart) and then returns
`fixtures/wrap-sample.json` for any valid address. Build the whole UI against this first. The fixture must
reproduce the reference design's numbers exactly ($284,512 moved, 1,284 transfers, USDC 68%, Base 46%,
$41.20 fees, March 14, The Bridge Hopper…) so the UI can be compared side by side with the reference.

### 5.5 Share images
- `app/w/[address]/opengraph-image.tsx` and `app/api/og/route.tsx` render `ShareCard` at 1200×630: cobalt
  background, the paper-coloured share card from the reference's last slide (title "My 2026, wrapped.",
  short address, six stats: Moved, Fees, Top coin, Home chain, Transfers, Archetype). Load Archivo 900 and Inter
  font files for `ImageResponse`.
- They read the cached `WrapResult`. If it's not cached yet, render a generic branded card ("Stablecoin Wrapped").
- "Download image" links to `/api/og?address=…&year=…` with `Content-Disposition: attachment; filename="stablecoin-wrapped-2026.png"`.

---

## 6. Stats, copy and rules

### 6.1 Definitions
- **moved** = received + sent (USD at par). **self** transfers (wallet to itself) count once in `transfers`
  but not in received/sent.
- **transfers** = count of `Transfer` records. **sentTx** = count of unique tx hashes the wallet sent (fee-paying).
- **activeDays** = days with ≥1 transfer. **perDay** = moved / days in year. **avgTransfer** = moved / transfers.
- **fees.perTx** = fees.total / sentTx.
- **peakHour** = argmax of `hours` (ties → latest hour).
- **biggestDay** = date with max USD volume; `top` = the largest single transfer that day.

### 6.2 Shares
Round with the largest-remainder method so shares are integers summing to 100. Show at most 4 coins and
5 chains; fold the rest into "Other".

### 6.3 Number formatting (`lib/format.ts`)
`money(284512)` → `$284,512`; fees always 2 decimals (`$41.20`); month chart labels `$40k`; dates `March 14`
in story and `Mar 14` in tables; token amounts `38,400 USDC`; addresses `0x7a3f…d2e9` (first 6 + last 4,
Tron/Solana first 4 + last 4).

### 6.4 Story copy rules (`lib/copy.ts`, pure and unit-tested)
| Slide | Title | Subtitle |
|---|---|---|
| Intro | "You moved real money this year." | "{transfers} stablecoin transfers. {chainCount} chains. Zero banks involved. Let's see how it went." (if 1 chain: "1 chain.") |
| Total moved | `{moved}` (count-up) | "That's about {perDay} a day, every day of the year." |
| Top coin | share ≥ 60: "{coin} was your ride or die." · else "{coin} edged it out." | "{share}% of everything you moved was {coin}. {second} was a distant second." (omit 2nd sentence if only one coin; use "a close second" if gap < 15 pts) |
| Chains | top share ≥ 40: "You're a {Chain} local." · else "You're a chain nomad." | "{share}% of your volume happened on {Chain}{, with {second} as your weekend place}." |
| Fees | "{fees} in fees. For the whole year." | "Across the {sentTx} transactions you sent, that's about {perTx} each." (if sentTx = 0: title "Zero fees.", subtitle "You only received. Someone else paid the gas.") |
| Biggest day | "{Month Day}." | "{usd} in one day, mostly a single {amount} {token} transfer {to/from} {counterparty link} on {Chain}. Every square below is a day of your year." |
| Top five | "Your top five." (fewer than 5 → "Your top {n}.") | none |
| Habits | peak 21–3 "Certified night owl." · 4–8 "Early bird." · 11–14 "Lunch-break mover." · 9–17 otherwise "Nine-to-fiver." · else "Evening regular." | "Your busiest hour was {h am/pm}." |
| Archetype | "{archetype name}." | archetype description |
| Share | "Share your year" label + share card | buttons |

The "{transfers}" in the intro and hero use "10,000+" style wording when `capped` is true. That's the
only signal of the cap; do not add a footnote.

### 6.5 Archetypes (`lib/archetype.ts`), first match wins
| id | Rule | Name | Description |
|---|---|---|---|
| whale | moved ≥ 1,000,000 | The Whale | "Seven figures moved. When you send, the chain notices." |
| bridge_hopper | ≥ 3 chains and top chain share < 60 | The Bridge Hopper | "You were active on {n} chains and never let one take more than {topShare}% of your volume. Money goes where the fees are lowest, and you follow it." |
| payroll | inflows on ≥ 9 different months within ±2 days of the same day-of-month | The Payroll Pro | "Money landed like clockwork, month after month. Stablecoins are your payday." |
| micro | transfers ≥ 200 and median transfer < 20 | The Micro-Payer | "Hundreds of small payments, almost no fees. You use stablecoins like cash." |
| saver | received ≥ 2 × sent | The Stacker | "Way more in than out. You're building a stablecoin stack." |
| spender | sent ≥ 2 × received | The Spender | "Money in, money out, fast. Your wallet is a payments machine." |
| steady | default | The Steady Hand | "Balanced in, balanced out. No drama, just dollars on-chain." |

### 6.6 Explorer links (`lib/explorers.ts`)
| Chain | Address URL | Tx URL |
|---|---|---|
| ethereum | `https://etherscan.io/address/{a}` | `https://etherscan.io/tx/{h}` |
| base | `https://basescan.org/address/{a}` | `https://basescan.org/tx/{h}` |
| arbitrum | `https://arbiscan.io/address/{a}` | `https://arbiscan.io/tx/{h}` |
| optimism | `https://optimistic.etherscan.io/address/{a}` | `https://optimistic.etherscan.io/tx/{h}` |
| polygon | `https://polygonscan.com/address/{a}` | `https://polygonscan.com/tx/{h}` |
| solana | `https://solscan.io/account/{a}` | `https://solscan.io/tx/{h}` |
| tron | `https://tronscan.org/#/address/{a}` | `https://tronscan.org/#/transaction/{h}` |

Everything is linked: the wallet address in the dashboard header (to its primary chain, and each chain name
after it links to that chain's explorer page for the address), every counterparty (story slides 6 and 7,
dashboard tables), and every transaction ("View ↗" in Largest transfers). Use one `<ExplorerLink>` component.

---

## 7. Frontend design (match `docs/design-reference.html`)

### 7.1 Tokens (`app/globals.css`)
```css
:root{
  color-scheme:dark;
  --ink:#0d0d10; --paper:#f4f1ea;
  --cobalt:#2f3dff; --lime:#c6ff3a; --coral:#ff5a36; --pink:#ff9ad5; --sky:#7fd4ff; --sun:#ffd23f;
  --night:#16162a; --panel:#15151b; --kpi:#18181e; --track:#3a3a44;
  --usdc:#2f3dff; --usdt:#3fbf8f; --pyusd:#ff9ad5; --dai:#ffd23f;
}
body{margin:0;background:var(--ink);color:var(--paper);font:16px/1.5 var(--font-inter),system-ui,sans-serif}
h1,h2,h3,.big{font-family:var(--font-archivo),sans-serif;font-weight:900;letter-spacing:-.02em}
```
- Dark only. Big numbers and titles: Archivo 900, tight letter-spacing (-.02em to -.03em), line-height .9–.95.
- Focus ring: `3px solid var(--lime)`, offset 3px. Buttons ≥ 44 px tall.
- Links: inherit colour, underline 2px, offset 3px, underline colour 40% opacity → 100% on hover.
- `@media (prefers-reduced-motion: reduce)`: no auto-advance, no count-up, no transitions.

### 7.2 Landing (`/`)
Copy from the reference exactly: headline "Your 2026 in stablecoins." with **"Wrapped."** on its own line in
lime; lead paragraph; input + lime "Wrap my year" button; chain chips (Ethereum, Base, Arbitrum, Optimism,
Polygon, Solana, Tron); the three fanned, rotated preview cards on the right (cobalt / coral / lime).
The input is **empty** with placeholder `0x…, name.eth, T… or a Solana address`. Invalid input shows inline
error text under the field ("That doesn't look like a wallet address.").

### 7.3 Story (`components/story`)
- Frame: max 440 px wide, full height (max 860 px), centred on black; rounded 24 px only when the viewport is
  larger than the frame.
- Top: segmented progress bars (one per slide, 3 px, current one fills over **6.5 s**), short address + year,
  pause ▶/❚❚ and ✕ buttons (40 px round, translucent).
- Tap zones: left 35% = previous, right 65% = next. Keys: ← → Space (pause) Esc (go to dashboard).
  Links inside slides sit above the tap zones (`position:relative; z-index:4`).
- Enter animation: `.rise` elements fade/slide up 18 px, staggered 0.15 / 0.35 / 0.55 / 0.75 s. Bars grow
  with `cubic-bezier(.2,.8,.2,1)` over 1 s; the hero number counts up over 1.4 s (ease-out cubic).
- **Slides, in order (background / text colour):**
  1. Intro (cobalt / paper)
  2. Total moved (lime / ink): count-up number + Received and Sent bars
  3. Top coin (ink / paper): one bar per coin in coin colours on a `#1f1f26` track
  4. Chain personality (pink / ink): pop-in bubbles sized by share
  5. Fees (coral / ink): one ink bar per chain, scaled to the most expensive chain, labelled with `$x.xx`
  6. Biggest day (sky / ink): 53-column year heatmap of ink squares at 5 opacities
  7. Top five (sun / ink): numbered rows, counterparty names linked, amounts right-aligned
  8. Habits (ink / paper): 24 hour bars, peak hour in lime, axis labels 12 am / 12 pm / 11 pm
  9. Archetype (lime / ink): extra-large title
  10. Share (cobalt / paper): paper share card + buttons **"See full dashboard"** (lime) and **"Watch again"** (paper)
- The last slide doesn't auto-advance.

### 7.4 Dashboard (`components/dashboard`)
Max width 1240 px, 12-column grid, 14 px gaps, tiles with 22 px radius and 22 px padding. On screens
≤ 860 px every tile spans 12 columns.
- **Header:** "Your 2026 in stablecoins" (Archivo 900, up to 56 px), linked address + linked chain names
  below; buttons on the right: Replay story (paper), Copy summary (lime), Copy link (`#24242c`),
  Download image (`#24242c`), Wrap another wallet (`#24242c`).
- **Row 1:** Hero (span 8, cobalt): "Total moved in 2026", huge number (up to 96 px), sentence
  "Across {transfers} transfers on {n} chains, about {perDay} a day. You received {received} and sent {sent}.",
  lime pill "Archetype · {name}". | On-chain fees (span 4, coral): "{total} all year" + one ink bar per chain with `$x.xx`.
- **Row 2:** six KPI cards (`#18181e`, auto-fit min 150 px): Received, Sent, Transfers, Average transfer,
  Active days ("227 of 365"), Biggest day.
- **Row 3:** Volume by month (span 8, `#15151b`): title "{Mon} was your biggest month", 12 bars, peak bar lime,
  value labels above (`$40k`) | Stablecoins (span 4, paper): title "USDC all the way" (or "{coin} on top"), coin bars.
- **Row 4:** Chains (span 5, pink): title from §6.4, chain bars | Time of day (span 7, `#15151b`):
  title "{Habit}: busiest at {h}", hour bars, axis 12 am / 6 am / 12 pm / 6 pm / 11 pm.
- **Row 5:** Every day of your year (span 12, sky): title "{activeDays} active days · biggest on {date} ({usd})", heatmap.
- **Row 6:** Top counterparties (span 6, sun): "Where your money went", numbered table with linked names |
  Largest transfers (span 6, night `#16162a`): "Your five biggest moves", rows of date · amount + token ·
  linked counterparty · chain name · "View ↗" tx link.
- No footer text.

### 7.5 Loading screen
Cobalt full screen, Archivo 900 title "Wrapping your year…", the chain chips below; each chip turns lime
when its `done` event arrives and fades when `error`. Short address on top. Lasts as long as the stream; at
least 1.2 s so it never flashes.

### 7.6 Error and empty states (the only extra copy allowed)
- `no_activity`: single cobalt screen: "Quiet year." / "No stablecoin transfers found for this wallet in {year}." + "Try another wallet".
- `upstream` or every chain failed: "Couldn't reach the blockchain right now." + "Try again".
- 429: "Too many wraps at once. Give it a minute." + "Try again".

### 7.7 Copy actions
- **Copy summary:** `My {year} in stablecoins: moved {moved} across {transfers} transfers, paid {fees} in fees, mostly {topCoin} on {topChain}. Archetype: {archetype}. {url}`
- **Copy link:** the canonical `/w/{address}?year={year}` URL.
- Button label switches to "Copied" for 2 s.

---

## 8. Environment variables (`.env.example`)
```dotenv
ALCHEMY_API_KEY=replace_me
HELIUS_API_KEY=replace_me
TRONGRID_API_KEY=replace_me
# Provided automatically by the Vercel Upstash/Redis integration (either naming works; read both)
KV_REST_API_URL=
KV_REST_API_TOKEN=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
WRAP_DEFAULT_YEAR=2026
WRAP_FIXTURE=0
```
If no Redis variables are set (local dev), `lib/cache.ts` falls back to an in-memory `Map` and rate
limiting is disabled.

---

## 9. Testing
- **Unit (Vitest):**
  - `address.ts`: EVM/Tron/Solana/ENS detection, rejects garbage.
  - `stats.ts`: totals, self-transfers, shares summing to 100, months, timezone-correct days and hours, heatmap levels, capped flag.
  - `copy.ts`: every branch of §6.4. `archetype.ts`: every rule plus priority order.
  - `explorers.ts`: every chain URL pattern.
  - Providers: pagination, cap and fee math against recorded JSON fixtures (mock `fetch`).
- **E2E (Playwright, `WRAP_FIXTURE=1`):** landing → submit → loading → story advances on tap → ✕ → dashboard
  renders all tiles; all counterparty links have explorer `href`s; no console errors.
- Coverage ≥ 80% on `lib/`.

---

## 10. Phased build plan (commit + push at the end of every phase)

### Phase 1: Initialize and push to GitHub first
1. `npx create-next-app@latest stablecoin-wrapped --ts --eslint --app --no-tailwind --no-src-dir --import-alias "@/*"`.
2. Add `AGENTS.md`, `docs/design-reference.html`, MIT `LICENSE`, `.env.example`, `.gitignore` (must include `.env*.local`).
3. Install deps: `zod @upstash/redis @upstash/ratelimit bs58 p-limit` and dev deps `vitest @vitest/coverage-v8 @playwright/test prettier`.
4. `git init && git add -A && git commit -m "chore: scaffold stablecoin-wrapped"`.
5. `gh auth status`. If it fails, **stop and ask the human** to run `gh auth login`.
6. `gh repo create stablecoin-wrapped --public --source=. --remote=origin --description "Your year in stablecoins, wrapped. Spotify-Wrapped-style story + dashboard for any wallet." --push`
7. `gh repo edit --add-topic stablecoins,usdc,usdt,nextjs,vercel,blockchain,wrapped,data-visualization`
✅ Repo exists on GitHub with the scaffold, and `npm run dev` serves the default page.

### Phase 2: Design system port
Port tokens, fonts and base CSS from the reference into `globals.css`; build the `ui/` primitives (HBar,
MonthBars, HourBars, Heatmap, Bubble, CountUp, ExplorerLink, Button).
✅ A temporary `/dev/ui` page shows every primitive matching the reference. Push.

### Phase 3: Full UI on fixture data
Create `fixtures/wrap-sample.json` (the reference's numbers), the fixture-mode API, landing, loading, all 10 slides and the dashboard.
✅ With `WRAP_FIXTURE=1`, the app is visually indistinguishable from `docs/design-reference.html` at 1280 px
and 390 px widths (compare screenshots, store them in `docs/screenshots/`). Push.

### Phase 4: Seed data
Fill `data/tokens.json` and `data/labels.json` with sourced entries.
✅ Every row has a `source` URL; a unit test fails if any row lacks one. Push.

### Phase 5: Providers
Implement `http.ts`, Alchemy, Helius, TronGrid, prices, with mocked-fetch tests.
✅ A script `npm run probe -- <address>` prints transfer counts and fee totals per chain for a real wallet. Push.

### Phase 6: Stats, copy, archetypes
Pure functions with full unit tests.
✅ `npm test` green; coverage ≥ 80% on `lib/`. Push.

### Phase 7: API, cache, rate limit, streaming
`/api/wrap` with NDJSON, Redis cache, rate limit, ENS resolution.
✅ A real wallet wraps end-to-end locally; a second request is served from cache in < 300 ms. Push.

### Phase 8: Wire the UI to the real API
Streaming loading screen, error and empty states, copy actions, share images.
✅ Three real wallets (one EVM-heavy, one Tron, one Solana) render correctly; OG image renders at `/w/{address}/opengraph-image`. Push.

### Phase 9: Tests and CI
`.github/workflows/ci.yml` on push/PR: `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm test -- --coverage`,
`npx playwright install --with-deps chromium`, `WRAP_FIXTURE=1 npm run build && npx playwright test`.
✅ CI green on GitHub. Push.

### Phase 10: Deploy on Vercel
1. Ask the human to import the GitHub repo at vercel.com/new (framework auto-detected as Next.js), or run
   `npx vercel link` then `npx vercel` if the Vercel CLI is authenticated.
2. Add the **Upstash Redis** integration from the Vercel Marketplace (free plan) to the project; it injects the
   Redis env vars. **Ask the human before creating it.**
3. Ask the human for `ALCHEMY_API_KEY`, `HELIUS_API_KEY`, `TRONGRID_API_KEY` and add them to Production and
   Preview env vars (`npx vercel env add …` or the dashboard). Set `NEXT_PUBLIC_SITE_URL` to the production URL.
4. Deploy (push to `main` triggers it). Check that the `/api/wrap` function's max duration is within the plan's limit.
5. `gh repo edit --homepage https://<production-domain>`.
✅ Production URL wraps a real wallet; shared links unfurl with the OG card; Vercel function logs show no errors.

### Phase 11: README
Hero screenshot/GIF, live link, what it does (5 bullets), how it works (data flow diagram in mermaid: browser →
`/api/wrap` → Alchemy / Helius / TronGrid / DefiLlama → stats → Redis → stream), local setup
(`cp .env.example .env.local`, `npm i`, `WRAP_FIXTURE=1 npm run dev`), tech stack, data sources with links, license.
✅ Pushed; README renders on GitHub.

---

## 11. Definition of done
- [ ] Repo on GitHub, CI green, every phase committed and pushed.
- [ ] Live on Vercel; real EVM, Solana and Tron wallets wrap correctly.
- [ ] UI matches `docs/design-reference.html`; no fine-print lines anywhere.
- [ ] No wallet-health features; fees are on-chain only.
- [ ] Every address and transaction in the UI is an explorer link for the right chain.
- [ ] Every token and label seed row has a source URL.
- [ ] No secrets in git history (`git log -p | grep -iE "alchemy|helius|trongrid" | grep -iE "key=|api-key" ` finds no real keys).

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
