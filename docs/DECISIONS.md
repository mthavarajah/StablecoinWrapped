# Decisions

Deviations from AGENTS.md made during the build, with the reason for each.

1. **Next.js 16 scaffold without `cacheComponents`.** `create-next-app@latest` (Next 16.5) enables
   `cacheComponents`, which forbids the `runtime` route segment export that §5.1 requires. The app is fully
   dynamic, so the flag was removed and `export const runtime = 'nodejs'` kept.
2. **Scaffold built in a temp folder, then copied in.** `create-next-app` refuses a non-empty directory, and
   this folder already held `AGENTS.md` and the design reference. The Next.js agent-rules block that
   `next dev` writes into `AGENTS.md` is appended at the end of the file.
3. **Seed data is smaller than "roughly 50–150" labels.** `data/labels.json` holds 35 entries, each confirmed
   on Etherscan's public name tag page or in the project's official deployment docs (Uniswap, Circle CCTP).
   Tronscan and Solscan pages could not be read reliably, so no Tron or Solana labels are included rather
   than unverified ones. Every token row was also cross-checked on-chain (`npm run verify-seed`).
4. **USDT on L2s is USDT0.** Arbitrum, Polygon and the newer Optimism contract are Tether's USDT0 deployments
   (source: USDT0 docs); the legacy bridged Optimism USDT is kept too. PYUSD on Arbitrum and USDS/DAI on L2s
   come from verified explorer token pages because issuer docs returned 403/404 to automated fetches.
5. **ENS names are lowercased, not fully ENSIP-15 normalised.** Emoji or mixed-script names may not resolve.
6. **Payroll archetype uses each month's largest inflow.** "Inflows within ±2 days of the same day-of-month"
   would fire for any wallet that receives daily, so the rule looks at the day of each month's biggest inflow.
7. **"About" figures round to two significant digits** (`$779.48 → $780`), matching the reference copy.
8. **Tron fees come from the account transaction list, not `gettransactioninfobyid`.** One request returns
   200 transactions with `net_fee`/`energy_fee`, versus one request per transaction — the difference between
   ~50 and ~10,000 calls for a capped wallet, which would not fit in the function time limit.
9. **DefiLlama `batchHistorical` is GET.** AGENTS.md says POST; the endpoint returns 404 for POST.
10. **Solana fees are counted whenever the wallet is the fee payer** of a transaction that moved a tracked
    stablecoin (§4.3), so a swap into USDC that the wallet signed counts as a fee-paying transaction.
11. **Upstash Redis was added after the first deploy.** (Originally deployed without it.) `vercel integration add upstash/upstash-kv` stops at a marketplace
    terms page that must be accepted in a browser. Production runs on the in-memory cache fallback (§8):
    repeat wraps hit the cache only on the same warm instance, rate limiting is off, and share images show
    the generic card unless the wrap is cached on the instance rendering them. Accept the terms at
    https://vercel.com/mathus-projects-eff27781/~/integrations/accept-terms/upstash, then run
    `npx vercel integration add upstash/upstash-kv --meta primaryRegion=iad1` and redeploy; no code change needed.
12. **Only Ethereum is enabled on the Alchemy key.** Base, Arbitrum, Optimism and Polygon return HTTP 403, so
    EVM wraps currently show Ethereum only (the other chips fade on the loading screen, per §4.2). Enable
    those networks for the app in the Alchemy dashboard; no code change needed.
13. **Helius pages are 1,000 transactions** (the method's maximum) and version-1 transactions are accepted.
    Very high-frequency Solana bot wallets can still exceed the 50 s per-chain budget; that chain is then
    reported as failed instead of timing out the whole request.
14. **Partial wraps are cached for 10 minutes.** When some chains fail, the result is still cached briefly so
    share links and the OG image work, and the failed chains are retried after the short TTL. Complete wraps
    keep the 24 h TTL from §5.1.
