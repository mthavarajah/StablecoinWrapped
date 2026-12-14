import { pickArchetype } from './archetype';
import { CHAIN_ORDER } from './chains';
import { buildCopy } from './copy';
import { dateInTz, hourInTz } from './format';
import { labelFor } from './labels';
import { daysInYear, yearDates } from './time';
import type { ChainId, FeePaid, Transfer, TransferView, WrapResult } from './types';

/** Largest-remainder rounding: integer shares of `values` that sum to exactly 100. */
export function shares(values: number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  if (!values.length) return [];
  if (total <= 0) return values.map((_, i) => (i === 0 ? 100 : 0));
  const raw = values.map((v) => (v / total) * 100);
  const floors = raw.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - floors[i], i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of order) {
    if (left <= 0) break;
    floors[i]++;
    left--;
  }
  return floors;
}

/** Sort desc, keep `max` entries and fold the rest into a trailing "other" bucket. */
export function fold<K>(entries: [K, number][], max: number, other: K): { key: K; usd: number; share: number }[] {
  const sorted = [...entries].sort((a, b) => b[1] - a[1]);
  const kept: [K, number][] =
    sorted.length > max
      ? [...sorted.slice(0, max), [other, sorted.slice(max).reduce((a, [, v]) => a + v, 0)]]
      : sorted;
  const s = shares(kept.map(([, v]) => v));
  return kept.map(([key, usd], i) => ({ key, usd, share: s[i] })).filter((e, i) => i === 0 || e.share > 0);
}

/** 0 = no activity; 1–4 = quartiles of non-zero daily volume. */
export function heatLevels(values: number[]): (0 | 1 | 2 | 3 | 4)[] {
  const nz = values.filter((v) => v > 0).sort((a, b) => a - b);
  if (!nz.length) return values.map(() => 0);
  const q = (p: number) => nz[Math.min(nz.length - 1, Math.floor(p * nz.length))];
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  return values.map((v) => (v <= 0 ? 0 : v < q1 ? 1 : v < q2 ? 2 : v < q3 ? 3 : 4));
}

export function median(values: number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function view(t: Transfer): TransferView {
  const label = labelFor(t.chain, t.counterparty);
  return {
    chain: t.chain,
    hash: t.hash,
    timestamp: t.timestamp,
    token: t.token,
    amount: t.amount,
    direction: t.direction,
    counterparty: t.counterparty,
    ...(label ? { counterpartyLabel: label } : {}),
  };
}

export interface StatsInput {
  address: string;
  displayAddress: string;
  ens?: string;
  year: number;
  tz: string;
  transfers: Transfer[];
  fees: FeePaid[];
  capped: boolean;
}

/** Pure: transfers + priced fees → WrapResult. Returns null when there is no activity in the year. */
export function computeWrap(x: StatsInput): WrapResult | null {
  const yearStr = String(x.year);
  const dates = yearDates(x.year);
  const withDate = x.transfers
    .map((t) => ({ t, date: dateInTz(t.timestamp, x.tz) }))
    .filter(({ date }) => date.startsWith(yearStr));
  if (!withDate.length) return null;
  const all = withDate.map((w) => w.t);
  const moving = withDate.filter(({ t }) => t.direction !== 'self');

  const received = moving.filter(({ t }) => t.direction === 'in').reduce((a, { t }) => a + t.amount, 0);
  const sent = moving.filter(({ t }) => t.direction === 'out').reduce((a, { t }) => a + t.amount, 0);
  const moved = received + sent;

  const feeKeys = new Set(x.fees.map((f) => `${f.chain}:${f.hash}`));
  const sentTx = feeKeys.size;
  const feeTotal = x.fees.reduce((a, f) => a + f.usd, 0);
  const feeBy = new Map<ChainId, number>();
  for (const f of x.fees) feeBy.set(f.chain, (feeBy.get(f.chain) ?? 0) + f.usd);

  // days, months, hours
  const dayUsd = new Map<string, number>();
  const activeDates = new Set<string>();
  const months = Array.from({ length: 12 }, () => 0);
  const hours = Array.from({ length: 24 }, () => 0);
  for (const { t, date } of withDate) {
    activeDates.add(date);
    hours[hourInTz(t.timestamp, x.tz)]++;
    if (t.direction === 'self') continue;
    dayUsd.set(date, (dayUsd.get(date) ?? 0) + t.amount);
    months[Number(date.slice(5, 7)) - 1] += t.amount;
  }
  const dayVals = dates.map((d) => dayUsd.get(d) ?? 0);
  const levels = heatLevels(dayVals);
  const days = dates.map((date, i) => ({ date, usd: dayVals[i], level: activeDates.has(date) && !levels[i] ? 1 : levels[i] }));
  let peakHour = 0;
  hours.forEach((v, h) => {
    if (v >= hours[peakHour]) peakHour = h;
  });

  // biggest day + its largest transfer
  let bigDate = withDate[0].date;
  for (const d of dates) if ((dayUsd.get(d) ?? 0) > (dayUsd.get(bigDate) ?? 0)) bigDate = d;
  const onBig = withDate.filter((w) => w.date === bigDate).map((w) => w.t);
  const bigTop = [...onBig].sort((a, b) => (a.direction === 'self' ? 1 : 0) - (b.direction === 'self' ? 1 : 0) || b.amount - a.amount)[0];

  // coins, chains
  const coinUsd = new Map<string, number>();
  const chainUsd = new Map<ChainId, number>();
  const chainCount = new Map<ChainId, number>();
  for (const t of all) chainCount.set(t.chain, (chainCount.get(t.chain) ?? 0) + 1);
  for (const { t } of moving) {
    coinUsd.set(t.token, (coinUsd.get(t.token) ?? 0) + t.amount);
    chainUsd.set(t.chain, (chainUsd.get(t.chain) ?? 0) + t.amount);
  }
  if (!coinUsd.size) for (const t of all) coinUsd.set(t.token, 0);
  const chains = CHAIN_ORDER.filter((c) => chainCount.has(c));
  for (const c of chains) if (!chainUsd.has(c)) chainUsd.set(c, 0);
  const coins = fold([...coinUsd.entries()], 4, 'Other').map((c) => ({ symbol: c.key, usd: c.usd, share: c.share }));
  const chainSplit = fold<ChainId | 'other'>([...chainUsd.entries()], 5, 'other').map((c) => ({
    chain: c.key,
    usd: c.usd,
    share: c.share,
  }));
  const primaryChain = [...chains].sort(
    (a, b) => (chainUsd.get(b) ?? 0) - (chainUsd.get(a) ?? 0) || (chainCount.get(b) ?? 0) - (chainCount.get(a) ?? 0),
  )[0];

  // counterparties, largest
  const cpUsd = new Map<string, { address: string; chain: ChainId; usd: number }>();
  for (const { t } of moving) {
    const k = `${t.chain}:${t.counterparty}`;
    const e = cpUsd.get(k) ?? { address: t.counterparty, chain: t.chain, usd: 0 };
    e.usd += t.amount;
    cpUsd.set(k, e);
  }
  const counterparties = [...cpUsd.values()]
    .sort((a, b) => b.usd - a.usd)
    .slice(0, 5)
    .map((c) => {
      const label = labelFor(c.chain, c.address);
      return { ...c, ...(label ? { label } : {}) };
    });
  const largest = moving
    .map((w) => w.t)
    .sort((a, b) => b.amount - a.amount || b.timestamp - a.timestamp)
    .slice(0, 5)
    .map(view);

  // archetype
  const inflowByMonth = new Map<number, { day: number; amount: number }>();
  for (const { t, date } of moving) {
    if (t.direction !== 'in') continue;
    const m = Number(date.slice(5, 7)) - 1;
    const cur = inflowByMonth.get(m);
    if (!cur || t.amount > cur.amount) inflowByMonth.set(m, { day: Number(date.slice(8, 10)), amount: t.amount });
  }
  const topChainShare = chainSplit.find((c) => c.chain !== 'other')?.share ?? 100;
  const archetype = pickArchetype({
    moved,
    received,
    sent,
    transfers: all.length,
    chainCount: chains.length,
    topChainShare,
    medianTransfer: median(moving.map((w) => w.t.amount)),
    inflowDays: [...inflowByMonth.entries()].map(([month, v]) => ({ month, day: v.day })),
  });

  const totals = {
    moved,
    received,
    sent,
    transfers: all.length,
    sentTx,
    activeDays: activeDates.size,
    avgTransfer: moved / all.length,
    perDay: moved / daysInYear(x.year),
  };
  const fees = {
    total: feeTotal,
    byChain: [...feeBy.entries()].map(([chain, usd]) => ({ chain, usd })).sort((a, b) => b.usd - a.usd),
    perTx: sentTx ? feeTotal / sentTx : 0,
  };
  const biggestDay = { date: bigDate, usd: dayUsd.get(bigDate) ?? 0, top: view(bigTop) };

  return {
    address: x.address,
    displayAddress: x.displayAddress,
    ...(x.ens ? { ens: x.ens } : {}),
    year: x.year,
    tz: x.tz,
    chains,
    primaryChain,
    capped: x.capped,
    totals,
    coins,
    chainSplit,
    fees,
    months: months.map((usd, i) => ({ month: i + 1, usd })),
    days,
    hours,
    peakHour,
    biggestDay,
    counterparties,
    largest,
    archetype,
    copy: buildCopy({
      transfers: all.length,
      capped: x.capped,
      chainCount: chains.length,
      moved,
      perDay: totals.perDay,
      coins,
      chainSplit,
      fees,
      sentTx,
      biggestDay,
      topCount: counterparties.length,
      peakHour,
      archetype,
    }),
  };
}
