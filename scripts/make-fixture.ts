/**
 * Builds fixtures/wrap-sample.json from the numbers shown in docs/design-reference.html.
 * The pseudo-random heatmap and hour values reproduce the reference's own generator (seed 7).
 * Run: npx tsx scripts/make-fixture.ts
 */
import { writeFileSync } from 'node:fs';
import { pickArchetype } from '../lib/archetype';
import { buildCopy } from '../lib/copy';
import { displayAddress } from '../lib/address';
import type { ChainId, TransferView, WrapResult } from '../lib/types';

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ref371 = [...Array(371)].map(() => {
  const r = rnd();
  return r < 0.42 ? 0 : r < 0.7 ? 1 : r < 0.88 ? 2 : r < 0.97 ? 3 : 4;
});
const hours = [...Array(24)].map((_, h) =>
  Math.round(
    8 + 30 * Math.exp(-(((h - 23 + 24) % 24) ** 2) / 14) + 14 * Math.exp(-((h - 13) ** 2) / 10) + rnd() * 6,
  ),
);

// 365 days with the same 227 active days as the reference: drop the last six empty cells.
const levels = [...ref371];
for (let removed = 0, i = levels.length - 1; removed < 6; i--) {
  if (levels[i] === 0) {
    levels.splice(i, 1);
    removed++;
  }
}
const MAR14 = 31 + 28 + 13;
levels[MAR14] = 4;

const moved = 284512;
const mw = [5, 6, 14, 7, 8, 9, 6, 7, 10, 9, 8, 11];
const mTot = mw.reduce((a, b) => a + b, 0);
const monthUsd = mw.map((w) => Math.round((moved * w) / mTot));

const dates = levels.map((_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
const weight = [0, 1, 2.5, 5, 10];
const usd = levels.map(() => 0);
for (let m = 0; m < 12; m++) {
  const idx = dates.map((d, i) => [d, i] as const).filter(([d]) => Number(d.slice(5, 7)) === m + 1);
  let budget = monthUsd[m];
  const active = idx.filter(([, i]) => levels[i] > 0 && i !== MAR14).map(([, i]) => i);
  if (m === 2) {
    usd[MAR14] = 38400;
    budget -= 38400;
  }
  const wsum = active.reduce((a, i) => a + weight[levels[i]], 0);
  let left = budget;
  active.forEach((i, k) => {
    const v = k === active.length - 1 ? left : Math.round((budget * weight[levels[i]]) / wsum);
    usd[i] = v;
    left -= v;
  });
}

const ADDR = '0x7a3f9c21e0b4d58e6a1c3f02b9d7e4a6c815d2e9';
const CP = {
  nova: '0x3c1d8f0e2a9b47c6d5e8f1a2b3c4d5e6f7a8b9c0',
  lumen: '0x8e2f4a6b1c3d5e7f9a0b2c4d6e8f0a1b3c5d7e9f',
  orbit: '0x5b7d9f1a3c5e7a9b1d3f5a7c9e1b3d5f7a9c1e3b',
  anon: '0x91c47d2e5f8a0b3c6d9e2f5a8b1c4d7e0f3ae07a',
  harbor: '0x2a4c6e8f0b2d4f6a8c0e2b4d6f8a0c2e4b6d8f0a',
  arc: '0x6f1e3a5c7e9b1d3f5a7c9e1b3d5f7a9c1e3b5d7f',
};
const hash = (n: number) => '0x' + (n.toString(16) + 'a1b2c3d4e5f60718293a4b5c6d7e8f90').repeat(4).slice(0, 64);
const ts = (date: string) => Date.parse(date + 'T12:00:00Z') / 1000;
const tv = (
  date: string,
  amount: number,
  token: string,
  cp: string,
  label: string | undefined,
  chain: ChainId,
  n: number,
): TransferView => ({
  chain,
  hash: hash(n),
  timestamp: ts(date),
  token,
  amount,
  direction: 'out',
  counterparty: cp,
  ...(label ? { counterpartyLabel: label } : {}),
});

const largest = [
  tv('2026-03-14', 38400, 'USDC', CP.arc, 'Arc Bridge', 'ethereum', 1),
  tv('2026-09-02', 21000, 'USDC', CP.nova, 'Nova Exchange', 'base', 2),
  tv('2026-12-19', 17250, 'USDT', CP.anon, undefined, 'tron', 3),
  tv('2026-06-08', 12800, 'USDC', CP.lumen, 'Lumen DEX', 'solana', 4),
  tv('2026-10-27', 9900, 'PYUSD', CP.orbit, 'Orbit Payments', 'ethereum', 5),
];

const coins = [
  { symbol: 'USDC', share: 68 },
  { symbol: 'USDT', share: 24 },
  { symbol: 'PYUSD', share: 6 },
  { symbol: 'DAI', share: 2 },
].map((c) => ({ ...c, usd: Math.round((moved * c.share) / 100) }));
const chainSplit = (
  [
    ['base', 46],
    ['solana', 22],
    ['arbitrum', 14],
    ['ethereum', 11],
    ['tron', 7],
  ] as [ChainId, number][]
).map(([chain, share]) => ({ chain, share, usd: Math.round((moved * share) / 100) }));
const feeBy: { chain: ChainId; usd: number }[] = [
  { chain: 'ethereum', usd: 27.8 },
  { chain: 'base', usd: 6.1 },
  { chain: 'arbitrum', usd: 3.9 },
  { chain: 'tron', usd: 2.98 },
  { chain: 'solana', usd: 0.42 },
];
const totals = {
  moved,
  received: 153304,
  sent: 131208,
  transfers: 1284,
  sentTx: 214,
  activeDays: levels.filter((l) => l > 0).length,
  avgTransfer: moved / 1284,
  perDay: moved / 365,
};
const fees = { total: 41.2, byChain: feeBy, perTx: 41.2 / 214 };
const archetype = pickArchetype({
  moved,
  received: totals.received,
  sent: totals.sent,
  transfers: totals.transfers,
  chainCount: 5,
  topChainShare: 46,
  medianTransfer: 120,
  inflowDays: [],
});
const biggestDay = { date: '2026-03-14', usd: 38400, top: largest[0] };
const peakHour = hours.indexOf(Math.max(...hours));

const result: WrapResult = {
  address: ADDR,
  displayAddress: displayAddress(ADDR),
  year: 2026,
  tz: 'America/Toronto',
  chains: ['ethereum', 'base', 'arbitrum', 'solana', 'tron'],
  primaryChain: 'base',
  capped: false,
  totals,
  coins,
  chainSplit,
  fees,
  months: monthUsd.map((v, i) => ({ month: i + 1, usd: v })),
  days: dates.map((date, i) => ({ date, usd: usd[i], level: levels[i] as 0 | 1 | 2 | 3 | 4 })),
  hours,
  peakHour,
  biggestDay,
  counterparties: [
    { address: CP.nova, chain: 'ethereum', label: 'Nova Exchange', usd: 61200 },
    { address: CP.lumen, chain: 'ethereum', label: 'Lumen DEX', usd: 38950 },
    { address: CP.orbit, chain: 'ethereum', label: 'Orbit Payments', usd: 22410 },
    { address: CP.anon, chain: 'ethereum', usd: 14800 },
    { address: CP.harbor, chain: 'ethereum', label: 'Harbor Lending', usd: 12100 },
  ],
  largest,
  archetype,
  copy: buildCopy({
    transfers: totals.transfers,
    capped: false,
    chainCount: 5,
    moved,
    perDay: totals.perDay,
    coins,
    chainSplit,
    fees,
    sentTx: totals.sentTx,
    biggestDay,
    topCount: 5,
    peakHour,
    archetype,
  }),
};

writeFileSync(new URL('../fixtures/wrap-sample.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
console.log('wrote fixtures/wrap-sample.json', totals.activeDays, 'active days, peak', peakHour);
