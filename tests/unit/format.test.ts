import { describe, expect, it } from 'vitest';
import * as f from '@/lib/format';
import { daysInYear, yearDates, yearRange, zonedMidnight } from '@/lib/time';
import { parseYear } from '@/lib/year';
import { wrapQuery, chainsFor } from '@/lib/request';

describe('format', () => {
  it('money, fees, compact', () => {
    expect(f.money(284512)).toBe('$284,512');
    expect(f.fee(41.2)).toBe('$41.20');
    expect(f.compact(39832)).toBe('$40k');
    expect(f.compact(1_250_000)).toBe('$1.3M');
    expect(f.compact(800)).toBe('$800');
    expect(f.approxMoney(779.48)).toBe('$780');
    expect(f.approxMoney(54.4)).toBe('$54');
    expect(f.feeEach(0.1925)).toBe('19 cents');
    expect(f.feeEach(0.006)).toBe('1 cent');
    expect(f.feeEach(1.234)).toBe('$1.23');
    expect(f.count(1284)).toBe('1,284');
  });
  it('dates and hours', () => {
    expect(f.longDate('2026-03-14')).toBe('March 14');
    expect(f.shortDate('2026-03-14')).toBe('Mar 14');
    expect(f.shortDate('2026-09-02')).toBe('Sep 02');
    expect(f.tokenAmount(38400, 'USDC')).toBe('38,400 USDC');
    expect(f.hourLabel(0)).toBe('12 am');
    expect(f.hourLabel(12)).toBe('12 pm');
    expect(f.hourLabel(23)).toBe('11 pm');
    expect(f.dateInTz(1767225600, 'America/Toronto')).toBe('2025-12-31');
    expect(f.hourInTz(1767225600, 'Asia/Tokyo')).toBe(9);
  });
  it('short addresses', () => {
    expect(f.shortAddress('0x7a3f9c21e0b4d58e6a1c3f02b9d7e4a6c815d2e9')).toBe('0x7a3f…d2e9');
    expect(f.shortAddress('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t')).toBe('TR7N…Lj6t');
    expect(f.shortAddress('vitalik.eth')).toBe('vitalik.eth');
    expect(f.shortAddress('abc')).toBe('abc');
  });
});

describe('time + request', () => {
  it('year windows in a timezone', () => {
    expect(zonedMidnight(2026, 1, 1, 'UTC')).toBe(1767225600);
    expect(yearRange(2026, 'America/Toronto')).toEqual({ start: 1767243600, end: 1798779599 });
    expect(daysInYear(2028)).toBe(366);
    expect(yearDates(2026)).toHaveLength(365);
  });
  it('parses queries', () => {
    expect(parseYear('2025')).toBe(2025);
    expect(parseYear('nope')).toBe(2026);
    const q = wrapQuery.parse({ address: ' 0x7a3f9c21e0b4d58e6a1c3f02b9d7e4a6c815d2e9 ', year: 'x', tz: 'Mars/Base' });
    expect(q).toMatchObject({ year: 2026, tz: 'UTC' });
    expect(wrapQuery.safeParse({ address: 'nope' }).success).toBe(false);
    expect(chainsFor({ kind: 'tron', address: 'T' })).toEqual(['tron']);
    expect(chainsFor({ kind: 'solana', address: 'S' })).toEqual(['solana']);
    expect(chainsFor({ kind: 'ens', name: 'a.eth' })).toHaveLength(5);
  });
});

describe('audit fixes', () => {
  it('tiny fees and KPI dates', () => {
    expect(f.fee(0.0007)).toBe('<$0.01');
    expect(f.fee(0)).toBe('$0.00');
    expect(f.feeEach(0.0004)).toBe('less than a cent');
    expect(f.feeEach(0.012)).toBe('1 cent');
    expect(f.kpiDate('2026-03-14')).toBe('March 14');
    expect(f.kpiDate('2026-12-14')).toBe('Dec 14');
    expect(f.kpiDate('2026-09-02')).toBe('Sep 2');
  });
});
