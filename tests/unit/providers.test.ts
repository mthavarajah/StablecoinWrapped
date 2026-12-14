import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { backoff, fetchWithRetry } from '@/lib/providers/http';
import { fetchEvm, receiptFeeWei, toUnits } from '@/lib/providers/alchemy';
import { fetchSolana, transfersFromTx, type HeliusTx } from '@/lib/providers/helius';
import { fetchTron, tronFeeSun } from '@/lib/providers/trongrid';
import { priceFees } from '@/lib/prices';

const W = '0x7a3f9c21e0b4d58e6a1c3f02b9d7e4a6c815d2e9';
const CP = '0x28c6c06298d514db089934071355e5743bf21d60';
const USDC_BASE = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
const hex = (n: number | bigint) => '0x' + n.toString(16);
const json = (v: unknown) => new Response(JSON.stringify(v), { status: 200, headers: { 'content-type': 'application/json' } });

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  backoff.baseMs = 1;
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('http', () => {
  it('retries 429/5xx then succeeds', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 429 }));
    fetchMock.mockResolvedValueOnce(new Response('', { status: 503 }));
    fetchMock.mockResolvedValueOnce(json({ ok: 1 }));
    const r = await fetchWithRetry('https://x.test');
    expect(await r.json()).toEqual({ ok: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
  it('does not retry 4xx', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 400 }));
    await expect(fetchWithRetry('https://x.test')).rejects.toThrow('HTTP 400');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it('gives up after 3 retries', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 500 }));
    await expect(fetchWithRetry('https://x.test')).rejects.toThrow('HTTP 500');
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});

describe('alchemy', () => {
  it('fee math: gasUsed × effectiveGasPrice + l1Fee', () => {
    expect(receiptFeeWei({ transactionHash: '0x1', from: W, gasUsed: hex(21000), effectiveGasPrice: hex(1e9) })).toBe(
      21000n * 1_000_000_000n,
    );
    expect(
      receiptFeeWei({ transactionHash: '0x1', from: W, gasUsed: hex(100), effectiveGasPrice: hex(2), l1Fee: hex(50) }),
    ).toBe(250n);
    expect(toUnits(hex(1_500_000n), 6)).toBe(1.5);
  });

  function evmServer(opts: { pages: number; perPage: number }) {
    // blocks: block n has timestamp 1_700_000_000 + n*2 ; latest = 30_000_000
    const LATEST = 30_000_000;
    const tsOf = (n: number) => 1_700_000_000 + n * 2;
    let pageCalls = 0;
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      if (Array.isArray(body)) {
        return json(
          body.map((c: { id: number; params: string[] }) => ({
            id: c.id,
            result: {
              transactionHash: c.params[0],
              from: W,
              gasUsed: hex(50_000),
              effectiveGasPrice: hex(1_000_000_000),
              l1Fee: hex(1000),
            },
          })),
        );
      }
      if (body.method === 'eth_getBlockByNumber') {
        const n = body.params[0] === 'latest' ? LATEST : parseInt(body.params[0], 16);
        return json({ result: { number: hex(n), timestamp: hex(tsOf(n)) } });
      }
      if (body.method === 'alchemy_getAssetTransfers') {
        const p = body.params[0];
        const out = Boolean(p.fromAddress);
        const page = p.pageKey ? Number(p.pageKey) : 0;
        pageCalls++;
        const transfers = Array.from({ length: opts.perPage }, (_, i) => ({
          uniqueId: `${out ? 'o' : 'i'}-${page}-${i}`,
          hash: `0x${out ? 'a' : 'b'}${page}${i}`,
          from: out ? W : CP,
          to: out ? CP : W,
          rawContract: { address: USDC_BASE.toLowerCase(), value: hex(2_500_000), decimal: '0x6' },
          metadata: { blockTimestamp: new Date((1_760_000_000 - page * 1000 - i) * 1000).toISOString() },
        }));
        return json({ result: { transfers, ...(page + 1 < opts.pages ? { pageKey: String(page + 1) } : {}) } });
      }
      throw new Error('unexpected ' + body.method);
    });
    return { pageCalls: () => pageCalls };
  }

  it('paginates both directions, maps direction/amount and fetches receipts', async () => {
    const s = evmServer({ pages: 2, perPage: 3 });
    const r = await fetchEvm('base', W, { start: 1_740_000_000, end: 1_770_000_000 }, 'k');
    expect(s.pageCalls()).toBe(4);
    expect(r.transfers).toHaveLength(12);
    expect(r.transfers.filter((t) => t.direction === 'out')).toHaveLength(6);
    expect(r.transfers[0]).toMatchObject({ chain: 'base', token: 'USDC', amount: 2.5 });
    expect(r.transfers.find((t) => t.direction === 'in')?.counterparty).toBe(CP);
    expect(r.capped).toBe(false);
    expect(r.fees).toHaveLength(6);
    expect(r.fees[0].native).toBeCloseTo((50_000 * 1e9 + 1000) / 1e18, 15);
  });

  it('stops at the cap and flags capped', async () => {
    evmServer({ pages: 5, perPage: 4 });
    const r = await fetchEvm('base', W, { start: 1_740_000_000, end: 1_770_000_000 }, 'k', 6);
    expect(r.transfers).toHaveLength(6);
    expect(r.capped).toBe(true);
  });
});

describe('helius', () => {
  const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
  const SW = 'Wallet1111111111111111111111111111111111111';
  const tx = (sig: string, delta: number, payer = SW): HeliusTx => ({
    blockTime: 1_760_000_000,
    transaction: { signatures: [sig], message: { accountKeys: [{ pubkey: payer, signer: true }] } },
    meta: {
      err: null,
      fee: 5000,
      preTokenBalances: [
        { accountIndex: 1, mint: USDC, owner: SW, uiTokenAmount: { amount: '10000000', decimals: 6 } },
        { accountIndex: 2, mint: USDC, owner: 'Other', uiTokenAmount: { amount: '10000000', decimals: 6 } },
      ],
      postTokenBalances: [
        { accountIndex: 1, mint: USDC, owner: SW, uiTokenAmount: { amount: String(10_000_000 + delta), decimals: 6 } },
        { accountIndex: 2, mint: USDC, owner: 'Other', uiTokenAmount: { amount: String(10_000_000 - delta), decimals: 6 } },
      ],
    },
  });

  it('derives transfers from balance changes', () => {
    expect(transfersFromTx(tx('s1', -3_000_000), SW)).toEqual([
      { chain: 'solana', hash: 's1', timestamp: 1_760_000_000, direction: 'out', token: 'USDC', amount: 3, counterparty: 'Other' },
    ]);
    expect(transfersFromTx(tx('s2', 1_500_000), SW)[0]).toMatchObject({ direction: 'in', amount: 1.5 });
  });

  it('paginates, records fees only when the wallet paid them, respects the cap', async () => {
    let calls = 0;
    fetchMock.mockImplementation(async () => {
      calls++;
      const data = [tx(`a${calls}`, -1_000_000), tx(`b${calls}`, 2_000_000, 'SomeoneElse')];
      return json({ result: { data, paginationToken: calls < 3 ? `t${calls}` : null } });
    });
    const r = await fetchSolana(SW, { start: 0, end: 2e9 }, 'k');
    expect(calls).toBe(3);
    expect(r.transfers).toHaveLength(6);
    expect(r.fees).toHaveLength(3);
    expect(r.fees[0].native).toBe(0.000005);
    calls = 0;
    const c = await fetchSolana(SW, { start: 0, end: 2e9 }, 'k', 3);
    expect(c.transfers).toHaveLength(3);
    expect(c.capped).toBe(true);
  });
});

describe('trongrid', () => {
  const TW = 'TV6MuMXfmLbBqPZvBHdwFsDnQeVfnmiuSi';
  it('fee is the larger of ret.fee and net+energy fees', () => {
    expect(tronFeeSun({ txID: 'x', block_timestamp: 0, net_fee: 345000, energy_fee: 1_000_000 })).toBe(1_345_000);
    expect(tronFeeSun({ txID: 'x', block_timestamp: 0, ret: [{ fee: 2_000_000 }] })).toBe(2_000_000);
  });

  it('paginates by fingerprint and prices fees from the account tx list', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/transactions/trc20')) {
        const second = url.includes('fingerprint=');
        return json({
          data: [
            {
              transaction_id: second ? 'tx2' : 'tx1',
              token_info: { address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', decimals: 6, symbol: 'USDT' },
              block_timestamp: 1_760_000_000_000,
              from: second ? 'TOther' : TW,
              to: second ? TW : 'TOther',
              type: 'Transfer',
              value: '17250000000',
            },
          ],
          meta: second ? {} : { fingerprint: 'fp1' },
        });
      }
      return json({ data: [{ txID: 'tx1', block_timestamp: 1_760_000_000_000, net_fee: 345000, energy_fee: 13_000_000 }] });
    });
    const r = await fetchTron(TW, { start: 0, end: 2e9 }, 'k');
    expect(r.transfers.map((t) => [t.hash, t.direction, t.amount])).toEqual([
      ['tx1', 'out', 17250],
      ['tx2', 'in', 17250],
    ]);
    expect(r.fees).toEqual([{ chain: 'tron', hash: 'tx1', timestamp: 1_760_000_000, native: 13.345 }]);
    const call = fetchMock.mock.calls[0];
    expect((call[1] as RequestInit).headers).toMatchObject({ 'TRON-PRO-API-KEY': 'k' });
  });
});

describe('prices', () => {
  it('converts fees at the day price', async () => {
    fetchMock.mockImplementation(async () =>
      json({
        coins: {
          'coingecko:ethereum': { prices: [{ timestamp: Date.parse('2026-03-14T12:00:00Z') / 1000, price: 2000 }] },
        },
      }),
    );
    const out = await priceFees([
      { chain: 'base', hash: 'h', timestamp: Date.parse('2026-03-14T08:00:00Z') / 1000, native: 0.001 },
    ]);
    expect(out[0].usd).toBe(2);
    expect(String(fetchMock.mock.calls[0][0])).toContain('coins.llama.fi/batchHistorical');
  });
});
