import { describe, expect, it } from 'vitest';
import { buildCopy, habit, transferCount, type CopyInput } from '@/lib/copy';
import sample from '@/fixtures/wrap-sample.json';

const base: CopyInput = {
  transfers: 1284,
  capped: false,
  chainCount: 5,
  moved: 284512,
  perDay: 779.48,
  coins: [
    { symbol: 'USDC', share: 68 },
    { symbol: 'USDT', share: 24 },
  ],
  chainSplit: [
    { chain: 'base', share: 46 },
    { chain: 'solana', share: 22 },
  ],
  fees: { total: 41.2, perTx: 41.2 / 214 },
  sentTx: 214,
  biggestDay: { date: '2026-03-14', usd: 38400, top: { amount: 38400, token: 'USDC', direction: 'out', chain: 'ethereum' } },
  topCount: 5,
  peakHour: 23,
  archetype: { name: 'The Bridge Hopper', description: 'desc' },
};
const c = (o: Partial<CopyInput>) => buildCopy({ ...base, ...o });

describe('copy', () => {
  it('reproduces the reference fixture copy', () => {
    expect(c({}).intro.sub).toBe(sample.copy.intro.sub);
    expect(c({}).total.sub).toBe("That's about $780 a day, every day of the year.");
    expect(c({}).fees).toEqual({
      title: '$41.20 in fees. For the whole year.',
      sub: "Across the 214 transactions you sent, that's about 19 cents each.",
    });
    expect(c({}).biggest).toEqual({
      title: 'March 14.',
      pre: '$38,400 in one day, mostly a single 38,400 USDC transfer to ',
      post: ' on Ethereum. Every square below is a day of your year.',
    });
  });
  it('intro: 1 chain and capped', () => {
    expect(c({ chainCount: 1 }).intro.sub).toContain('1,284 stablecoin transfers. 1 chain. Zero banks');
    expect(c({ transfers: 23_456, capped: true }).intro.sub).toMatch(/^23,000\+ stablecoin/);
    expect(transferCount(10_000, true)).toBe('10,000+');
    expect(transferCount(1284, false)).toBe('1,284');
  });
  it('top coin branches', () => {
    expect(c({}).coin).toMatchObject({ title: 'USDC was your ride or die.', tile: 'USDC all the way' });
    expect(c({}).coin.sub).toBe('68% of everything you moved was USDC. USDT was a distant second.');
    const close = c({ coins: [{ symbol: 'USDT', share: 52 }, { symbol: 'USDC', share: 48 }] }).coin;
    expect(close).toMatchObject({ title: 'USDT edged it out.', tile: 'USDT on top' });
    expect(close.sub).toBe('52% of everything you moved was USDT. USDC was a close second.');
    expect(c({ coins: [{ symbol: 'USDC', share: 100 }] }).coin.sub).toBe('100% of everything you moved was USDC.');
    expect(c({ coins: [{ symbol: 'USDC', share: 59 }, { symbol: 'DAI', share: 41 }] }).coin.sub).toContain('a distant');
  });
  it('chain branches', () => {
    expect(c({}).chains).toEqual({
      title: "You're a Base local.",
      sub: '46% of your volume happened on Base, with Solana as your weekend place.',
      tile: 'Base local',
    });
    const nomad = c({ chainSplit: [{ chain: 'tron', share: 39 }, { chain: 'base', share: 31 }, { chain: 'other', share: 30 }] });
    expect(nomad.chains.title).toBe("You're a chain nomad.");
    expect(nomad.chains.tile).toBe('Chain nomad');
    expect(c({ chainSplit: [{ chain: 'tron', share: 100 }] }).chains.sub).toBe('100% of your volume happened on Tron.');
  });
  it('fees branches', () => {
    expect(c({ sentTx: 0 }).fees).toEqual({ title: 'Zero fees.', sub: 'You only received. Someone else paid the gas.' });
    expect(c({ sentTx: 1, fees: { total: 3.5, perTx: 3.5 } }).fees.sub).toBe(
      "Across the 1 transaction you sent, that's about $3.50 each.",
    );
  });
  it('biggest day "from" for inflows', () => {
    const b = c({ biggestDay: { ...base.biggestDay, top: { amount: 500, token: 'USDT', direction: 'in', chain: 'tron' } } });
    expect(b.biggest.pre).toContain('500 USDT transfer from ');
    expect(b.biggest.post).toContain(' on Tron.');
  });
  it('top N', () => {
    expect(c({}).top.title).toBe('Your top five.');
    expect(c({ topCount: 3 }).top.title).toBe('Your top three.');
  });
  it('habits for every hour band', () => {
    const titles = Array.from({ length: 24 }, (_, h) => habit(h).title);
    expect(titles[21]).toBe('Certified night owl.');
    expect(titles[3]).toBe('Certified night owl.');
    expect(titles[0]).toBe('Certified night owl.');
    expect(titles[4]).toBe('Early bird.');
    expect(titles[8]).toBe('Early bird.');
    expect(titles[9]).toBe('Nine-to-fiver.');
    expect(titles[11]).toBe('Lunch-break mover.');
    expect(titles[14]).toBe('Lunch-break mover.');
    expect(titles[17]).toBe('Nine-to-fiver.');
    expect(titles[18]).toBe('Evening regular.');
    expect(titles[20]).toBe('Evening regular.');
    expect(c({ peakHour: 12 }).habits).toEqual({
      title: 'Lunch-break mover.',
      short: 'Lunch-break mover',
      sub: 'Your busiest hour was 12 pm.',
    });
    expect(c({}).habits.sub).toBe('Your busiest hour was 11 pm.');
  });
  it('archetype', () => {
    expect(c({}).archetype).toEqual({ title: 'The Bridge Hopper.', sub: 'desc' });
  });
});

describe('sub-cent fees copy', () => {
  it('drops "about" for less than a cent', () => {
    expect(c({ sentTx: 5, fees: { total: 0.001, perTx: 0.0002 } }).fees).toEqual({
      title: '<$0.01 in fees. For the whole year.',
      sub: "Across the 5 transactions you sent, that's less than a cent each.",
    });
  });
});
