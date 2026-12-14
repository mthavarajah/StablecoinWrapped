import { chainName } from './chains';
import { approxMoney, count, fee, feeEach, hourLabel, longDate, money, tokenAmount } from './format';
import type { ChainId, Direction, StoryCopy } from './types';

export interface CopyInput {
  transfers: number;
  capped: boolean;
  chainCount: number;
  moved: number;
  perDay: number;
  coins: { symbol: string; share: number }[];
  chainSplit: { chain: ChainId | 'other'; share: number }[];
  fees: { total: number; perTx: number };
  sentTx: number;
  biggestDay: {
    date: string;
    usd: number;
    top: { amount: number; token: string; direction: Direction; chain: ChainId };
  };
  topCount: number;
  peakHour: number;
  archetype: { name: string; description: string };
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five'];

/** `1,284`, or `10,000+` when any chain hit the cap. */
export function transferCount(n: number, capped: boolean): string {
  if (!capped) return count(n);
  return count(Math.max(1000, Math.floor(n / 1000) * 1000)) + '+';
}

export function habit(peak: number): { title: string; short: string } {
  if (peak >= 21 || peak <= 3) return { title: 'Certified night owl.', short: 'Night owl' };
  if (peak >= 4 && peak <= 8) return { title: 'Early bird.', short: 'Early bird' };
  if (peak >= 11 && peak <= 14) return { title: 'Lunch-break mover.', short: 'Lunch-break mover' };
  if (peak >= 9 && peak <= 17) return { title: 'Nine-to-fiver.', short: 'Nine-to-fiver' };
  return { title: 'Evening regular.', short: 'Evening regular' };
}

export function buildCopy(x: CopyInput): StoryCopy {
  const chainsWord = x.chainCount === 1 ? '1 chain.' : `${x.chainCount} chains.`;

  const [c1, c2] = x.coins.filter((c) => c.symbol !== 'Other' && c.share > 0);
  let coinSub = `${c1.share}% of everything you moved was ${c1.symbol}.`;
  if (c2) coinSub += ` ${c2.symbol} was ${c1.share - c2.share < 15 ? 'a close' : 'a distant'} second.`;

  const [h1, h2] = x.chainSplit.filter((c) => c.chain !== 'other' && c.share > 0);
  const h1Name = chainName(h1.chain);
  const local = h1.share >= 40;
  const chainSub =
    `${h1.share}% of your volume happened on ${h1Name}` +
    (h2 ? `, with ${chainName(h2.chain)} as your weekend place.` : '.');

  const fees =
    x.sentTx === 0
      ? { title: 'Zero fees.', sub: 'You only received. Someone else paid the gas.' }
      : {
          title: `${fee(x.fees.total)} in fees. For the whole year.`,
          sub: `Across the ${count(x.sentTx)} ${x.sentTx === 1 ? 'transaction' : 'transactions'} you sent, that's ${x.fees.perTx < 0.005 ? '' : 'about '}${feeEach(x.fees.perTx)} each.`,
        };

  const t = x.biggestDay.top;
  const h = habit(x.peakHour);

  return {
    intro: {
      title: 'You moved real money this year.',
      sub: `${transferCount(x.transfers, x.capped)} stablecoin transfers. ${chainsWord} Zero banks involved. Let's see how it went.`,
    },
    total: { title: money(x.moved), sub: `That's about ${approxMoney(x.perDay)} a day, every day of the year.` },
    coin: {
      title: c1.share >= 60 ? `${c1.symbol} was your ride or die.` : `${c1.symbol} edged it out.`,
      sub: coinSub,
      tile: c1.share >= 60 ? `${c1.symbol} all the way` : `${c1.symbol} on top`,
    },
    chains: {
      title: local ? `You're a ${h1Name} local.` : "You're a chain nomad.",
      sub: chainSub,
      tile: local ? `${h1Name} local` : 'Chain nomad',
    },
    fees,
    biggest: {
      title: `${longDate(x.biggestDay.date)}.`,
      pre: `${money(x.biggestDay.usd)} in one day, mostly a single ${tokenAmount(t.amount, t.token)} transfer ${t.direction === 'in' ? 'from' : 'to'} `,
      post: ` on ${chainName(t.chain)}. Every square below is a day of your year.`,
    },
    top: { title: x.topCount >= 5 ? 'Your top five.' : `Your top ${WORDS[x.topCount] ?? x.topCount}.` },
    habits: { title: h.title, short: h.short, sub: `Your busiest hour was ${hourLabel(x.peakHour)}.` },
    archetype: { title: `${x.archetype.name}.`, sub: x.archetype.description },
  };
}
