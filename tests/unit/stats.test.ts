import { describe, expect, it } from 'vitest';
import { computeWrap, fold, heatLevels, median, shares } from '@/lib/stats';
import type { ChainId, Direction, FeePaid, Transfer } from '@/lib/types';

const W = '0x7a3f9c21e0b4d58e6a1c3f02b9d7e4a6c815d2e9';
const BINANCE = '0x28c6c06298d514db089934071355e5743bf21d60';
let n = 0;
const tx = (iso: string, direction: Direction, amount: number, o: Partial<Transfer> = {}): Transfer => ({
  chain: 'ethereum',
  hash: `0x${(++n).toString(16)}`,
  timestamp: Date.parse(iso) / 1000,
  direction,
  token: 'USDC',
  amount,
  counterparty: BINANCE,
  ...o,
});
const run = (transfers: Transfer[], fees: FeePaid[] = [], o: { tz?: string; capped?: boolean } = {}) =>
  computeWrap({ address: W, displayAddress: W, year: 2026, tz: o.tz ?? 'UTC', transfers, fees, capped: o.capped ?? false });

describe('helpers', () => {
  it('largest remainder shares sum to 100', () => {
    expect(shares([1, 1, 1])).toEqual([34, 33, 33]);
    expect(shares([2, 1])).toEqual([67, 33]);
    expect(shares([0, 0])).toEqual([100, 0]);
    expect(shares([])).toEqual([]);
    for (const vals of [[5, 7, 11, 13], [0.1, 99.9], [1, 2, 3, 4, 5, 6, 7]]) {
      expect(shares(vals).reduce((a, b) => a + b, 0)).toBe(100);
    }
  });
  it('folds extra entries into other', () => {
    const f = fold<string>([['a', 50], ['b', 20], ['c', 15], ['d', 10], ['e', 3], ['f', 2]], 4, 'Other');
    expect(f.map((x) => x.key)).toEqual(['a', 'b', 'c', 'd', 'Other']);
    expect(f[4].usd).toBe(5);
    expect(f.reduce((a, x) => a + x.share, 0)).toBe(100);
  });
  it('heat levels are quartiles of non-zero values', () => {
    expect(heatLevels([0, 1, 2, 3, 4])).toEqual([0, 1, 2, 3, 4]);
    expect(heatLevels([0, 0])).toEqual([0, 0]);
  });
  it('median', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBe(0);
  });
});

describe('computeWrap', () => {
  it('returns null with no activity in the year', () => {
    expect(run([])).toBeNull();
    expect(run([tx('2025-06-01T00:00:00Z', 'in', 5)])).toBeNull();
  });

  it('computes totals; self transfers count once but not in volume', () => {
    const r = run(
      [
        tx('2026-03-14T10:00:00Z', 'in', 1000),
        tx('2026-03-14T11:00:00Z', 'out', 400, { hash: '0xfee1' }),
        tx('2026-05-01T11:00:00Z', 'self', 999),
        tx('2026-05-02T23:30:00Z', 'out', 100, { token: 'USDT', chain: 'tron', counterparty: 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE', hash: 'tronhash' }),
      ],
      [
        { chain: 'ethereum', hash: '0xfee1', timestamp: 0, native: 0.0001, usd: 0.3 },
        { chain: 'tron', hash: 'tronhash', timestamp: 0, native: 10, usd: 2.9 },
      ],
    )!;
    expect(r.totals).toMatchObject({ moved: 1500, received: 1000, sent: 500, transfers: 4, sentTx: 2, activeDays: 3 });
    expect(r.totals.avgTransfer).toBe(375);
    expect(r.totals.perDay).toBeCloseTo(1500 / 365);
    expect(r.fees.total).toBeCloseTo(3.2);
    expect(r.fees.perTx).toBeCloseTo(1.6);
    expect(r.fees.byChain.map((f) => f.chain)).toEqual(['tron', 'ethereum']);
    expect(r.chains).toEqual(['ethereum', 'tron']);
    expect(r.primaryChain).toBe('ethereum');
    expect(r.coins.map((c) => [c.symbol, c.share])).toEqual([
      ['USDC', 93],
      ['USDT', 7],
    ]);
    expect(r.chainSplit.reduce((a, c) => a + c.share, 0)).toBe(100);
    expect(r.months[2].usd).toBe(1400);
    expect(r.months).toHaveLength(12);
    expect(r.days).toHaveLength(365);
    expect(r.biggestDay).toMatchObject({ date: '2026-03-14', usd: 1400, top: { amount: 1000, direction: 'in' } });
    expect(r.counterparties[0]).toMatchObject({ address: BINANCE, chain: 'ethereum', label: 'Binance', usd: 1400 });
    expect(r.largest[0]).toMatchObject({ amount: 1000, counterpartyLabel: 'Binance' });
    expect(r.largest.every((t) => t.direction !== 'self')).toBe(true);
    expect(r.days.find((d) => d.date === '2026-05-01')?.level).toBe(1);
    expect(r.days.find((d) => d.date === '2026-01-01')?.level).toBe(0);
  });

  it('uses the viewer timezone for days and hours', () => {
    const t = tx('2026-01-01T03:00:00Z', 'in', 10);
    const utc = run([t])!;
    expect(utc.biggestDay.date).toBe('2026-01-01');
    expect(utc.peakHour).toBe(3);
    // 03:00 UTC on Jan 1 is still Dec 31 2025 in Toronto → outside the year
    expect(run([t], [], { tz: 'America/Toronto' })).toBeNull();
    const late = run([tx('2026-07-01T03:00:00Z', 'in', 10)], [], { tz: 'America/Toronto' })!;
    expect(late.biggestDay.date).toBe('2026-06-30');
    expect(late.peakHour).toBe(23);
    expect(late.hours.reduce((a, b) => a + b, 0)).toBe(1);
  });

  it('peak hour ties resolve to the latest hour', () => {
    const r = run([tx('2026-02-01T05:00:00Z', 'in', 1), tx('2026-02-01T20:00:00Z', 'in', 1)])!;
    expect(r.peakHour).toBe(20);
  });

  it('passes the capped flag through to copy', () => {
    const r = run([tx('2026-02-01T05:00:00Z', 'in', 1)], [], { capped: true })!;
    expect(r.capped).toBe(true);
    expect(r.copy.intro.sub).toMatch(/^1,000\+ stablecoin transfers\. 1 chain\./);
  });

  it('folds chains beyond five into other and picks bridge hopper', () => {
    const chains: ChainId[] = ['ethereum', 'base', 'arbitrum', 'optimism', 'polygon', 'tron'];
    const ts = chains.map((c, i) => tx(`2026-04-0${i + 1}T12:00:00Z`, 'in', 100 + i, { chain: c, hash: 'h' + c }));
    const r = run(ts)!;
    expect(r.chainSplit).toHaveLength(6);
    expect(r.chainSplit[5].chain).toBe('other');
    expect(r.archetype.id).toBe('bridge_hopper');
    expect(r.chains).toEqual(chains);
  });
});

describe('zero shares', () => {
  it('drops coins and chains that round to 0%', () => {
    const r = computeWrap({
      address: W,
      displayAddress: W,
      year: 2026,
      tz: 'UTC',
      capped: false,
      fees: [],
      transfers: [
        tx('2026-02-01T05:00:00Z', 'in', 100_000),
        tx('2026-02-02T05:00:00Z', 'in', 1, { token: 'USDT' }),
        tx('2026-02-03T05:00:00Z', 'in', 1, { chain: 'base' }),
      ],
    })!;
    expect(r.coins.map((c) => c.symbol)).toEqual(['USDC']);
    expect(r.chainSplit.map((c) => c.chain)).toEqual(['ethereum']);
    expect(r.chains).toEqual(['ethereum', 'base']);
    expect(r.copy.coin.sub).toBe('100% of everything you moved was USDC.');
    expect(r.copy.chains.sub).toBe('100% of your volume happened on Ethereum.');
  });
});
