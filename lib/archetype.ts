export interface ArchetypeInput {
  moved: number;
  received: number;
  sent: number;
  transfers: number;
  /** number of chains with ≥1 transfer */
  chainCount: number;
  /** top chain's share of volume, 0–100 */
  topChainShare: number;
  /** median transfer size in USD */
  medianTransfer: number;
  /** for each month (0–11) that had inflows, the day-of-month of its largest inflow */
  inflowDays: { month: number; day: number }[];
}

export interface Archetype {
  id: string;
  name: string;
  description: string;
}

/** ≥ 9 different months whose main inflow landed within ±2 days of the same day-of-month. */
export function isPayroll(inflowDays: { month: number; day: number }[]): boolean {
  const byMonth = new Map<number, number>();
  for (const d of inflowDays) if (!byMonth.has(d.month)) byMonth.set(d.month, d.day);
  if (byMonth.size < 9) return false;
  const days = [...byMonth.values()];
  for (let anchor = 1; anchor <= 31; anchor++) {
    if (days.filter((d) => Math.abs(d - anchor) <= 2).length >= 9) return true;
  }
  return false;
}

/** First matching rule wins (AGENTS.md §6.5). */
export function pickArchetype(x: ArchetypeInput): Archetype {
  if (x.moved >= 1_000_000) {
    return {
      id: 'whale',
      name: 'The Whale',
      description: 'Seven figures moved. When you send, the chain notices.',
    };
  }
  if (x.chainCount >= 3 && x.topChainShare < 60) {
    return {
      id: 'bridge_hopper',
      name: 'The Bridge Hopper',
      description: `You were active on ${x.chainCount} chains and never let one take more than ${x.topChainShare}% of your volume. Money goes where the fees are lowest, and you follow it.`,
    };
  }
  if (isPayroll(x.inflowDays)) {
    return {
      id: 'payroll',
      name: 'The Payroll Pro',
      description: 'Money landed like clockwork, month after month. Stablecoins are your payday.',
    };
  }
  if (x.transfers >= 200 && x.medianTransfer < 20) {
    return {
      id: 'micro',
      name: 'The Micro-Payer',
      description: 'Hundreds of small payments, almost no fees. You use stablecoins like cash.',
    };
  }
  if (x.received >= 2 * x.sent) {
    return {
      id: 'saver',
      name: 'The Stacker',
      description: "Way more in than out. You're building a stablecoin stack.",
    };
  }
  if (x.sent >= 2 * x.received) {
    return {
      id: 'spender',
      name: 'The Spender',
      description: 'Money in, money out, fast. Your wallet is a payments machine.',
    };
  }
  return {
    id: 'steady',
    name: 'The Steady Hand',
    description: 'Balanced in, balanced out. No drama, just dollars on-chain.',
  };
}
