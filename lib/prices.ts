import { cache } from './cache';
import { CHAINS } from './chains';
import { fetchJson, limiter } from './providers/http';
import type { FeePaid, RawFee } from './types';

const LLAMA = 'https://coins.llama.fi/batchHistorical';

interface LlamaResp {
  coins: Record<string, { prices: { timestamp: number; price: number }[] }>;
}

const dayOf = (ts: number) => new Date(ts * 1000).toISOString().slice(0, 10);
const noonOf = (day: string) => Date.parse(day + 'T12:00:00Z') / 1000;

/** USD price for each requested UTC day, one DefiLlama point per (coin, day), cached forever. */
export async function dailyPrices(coinId: string, days: string[]): Promise<Map<string, number>> {
  const c = cache();
  const out = new Map<string, number>();
  const missing: string[] = [];
  await Promise.all(
    [...new Set(days)].map(async (d) => {
      const v = await c.get<number>(`price:${coinId}:${d}`);
      if (v !== null) out.set(d, v);
      else missing.push(d);
    }),
  );
  missing.sort();
  for (let i = 0; i < missing.length; i += 150) {
    const chunk = missing.slice(i, i + 150);
    const coins = JSON.stringify({ [coinId]: chunk.map(noonOf) });
    const url = `${LLAMA}?coins=${encodeURIComponent(coins)}&searchWidth=6h`;
    const res = await limiter('llama')(() => fetchJson<LlamaResp>(url));
    for (const p of res.coins?.[coinId]?.prices ?? []) {
      const d = dayOf(p.timestamp);
      if (!out.has(d)) {
        out.set(d, p.price);
        // only freeze prices for days that are over
        if (d < new Date().toISOString().slice(0, 10)) await c.set(`price:${coinId}:${d}`, p.price);
      }
    }
  }
  return out;
}

/** Converts native fees to USD at the transaction day's price. Missing price → nearest known day. */
export async function priceFees(raw: RawFee[]): Promise<FeePaid[]> {
  const byCoin = new Map<string, RawFee[]>();
  for (const f of raw) {
    const id = CHAINS[f.chain].native.llamaId;
    byCoin.set(id, [...(byCoin.get(id) ?? []), f]);
  }
  const out: FeePaid[] = [];
  for (const [id, fees] of byCoin) {
    const prices = await dailyPrices(
      id,
      fees.map((f) => dayOf(f.timestamp)),
    );
    const known = [...prices.entries()].sort(([a], [b]) => a.localeCompare(b));
    for (const f of fees) {
      const d = dayOf(f.timestamp);
      let p = prices.get(d);
      if (p === undefined && known.length) {
        p = known.reduce((best, cur) =>
          Math.abs(noonOf(cur[0]) - f.timestamp) < Math.abs(noonOf(best[0]) - f.timestamp) ? cur : best,
        )[1];
      }
      out.push({ ...f, usd: f.native * (p ?? 0) });
    }
  }
  return out;
}
