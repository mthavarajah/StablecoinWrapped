import { describe, expect, it } from 'vitest';
import { isPayroll, pickArchetype, type ArchetypeInput } from '@/lib/archetype';

const base: ArchetypeInput = {
  moved: 10_000,
  received: 5_000,
  sent: 5_000,
  transfers: 50,
  chainCount: 1,
  topChainShare: 100,
  medianTransfer: 100,
  inflowDays: [],
};
const id = (o: Partial<ArchetypeInput>) => pickArchetype({ ...base, ...o }).id;
const payday = Array.from({ length: 10 }, (_, m) => ({ month: m, day: 14 + (m % 3) - 1 }));

describe('archetypes', () => {
  it('each rule', () => {
    expect(id({ moved: 1_000_000 })).toBe('whale');
    expect(id({ chainCount: 3, topChainShare: 59 })).toBe('bridge_hopper');
    expect(id({ inflowDays: payday })).toBe('payroll');
    expect(id({ transfers: 200, medianTransfer: 19.99 })).toBe('micro');
    expect(id({ received: 10_000, sent: 5_000 })).toBe('saver');
    expect(id({ received: 2_000, sent: 4_000 })).toBe('spender');
    expect(id({})).toBe('steady');
  });
  it('priority order: first match wins', () => {
    expect(id({ moved: 2_000_000, chainCount: 5, topChainShare: 30 })).toBe('whale');
    expect(id({ chainCount: 3, topChainShare: 40, inflowDays: payday })).toBe('bridge_hopper');
    expect(id({ inflowDays: payday, transfers: 500, medianTransfer: 5 })).toBe('payroll');
    expect(id({ transfers: 300, medianTransfer: 5, received: 9_000, sent: 1_000 })).toBe('micro');
    expect(id({ received: 9_000, sent: 1_000 })).toBe('saver');
  });
  it('boundaries', () => {
    expect(id({ moved: 999_999 })).toBe('steady');
    expect(id({ chainCount: 3, topChainShare: 60 })).toBe('steady');
    expect(id({ chainCount: 2, topChainShare: 50 })).toBe('steady');
    expect(id({ transfers: 199, medianTransfer: 1 })).toBe('steady');
  });
  it('bridge hopper description uses the numbers', () => {
    expect(pickArchetype({ ...base, chainCount: 5, topChainShare: 46 }).description).toContain(
      'active on 5 chains and never let one take more than 46% of your volume',
    );
  });
  it('payroll needs 9 months within ±2 days', () => {
    expect(isPayroll(payday)).toBe(true);
    expect(isPayroll(payday.slice(0, 8))).toBe(false);
    expect(isPayroll(Array.from({ length: 12 }, (_, m) => ({ month: m, day: 1 + m * 2 })))).toBe(false);
    expect(isPayroll([...payday, { month: 0, day: 30 }])).toBe(true);
  });
});
