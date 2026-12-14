import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProgressEvent, ProviderResult } from '@/lib/types';

vi.mock('@/lib/providers/alchemy', () => ({ fetchEvm: vi.fn(), resolveEns: vi.fn() }));
vi.mock('@/lib/providers/helius', () => ({ fetchSolana: vi.fn() }));
vi.mock('@/lib/providers/trongrid', () => ({ fetchTron: vi.fn() }));
vi.mock('@/lib/prices', () => ({
  priceFees: vi.fn(async (fees: { native: number }[]) => fees.map((f) => ({ ...f, usd: f.native * 2 }))),
}));

const { fetchEvm, resolveEns } = await import('@/lib/providers/alchemy');
const { fetchTron } = await import('@/lib/providers/trongrid');
const { resolveTarget, runWrap, cachedWrap } = await import('@/lib/wrap');

const W = '0x7a3f9c21e0b4d58e6a1c3f02b9d7e4a6c815d2e9';
const ok = (chain: ProviderResult['chain'], n: number): ProviderResult => ({
  chain,
  capped: false,
  fees: n ? [{ chain, hash: 'h0', timestamp: 1_772_000_000, native: 0.5 }] : [],
  transfers: Array.from({ length: n }, (_, i) => ({
    chain,
    hash: `h${i}`,
    timestamp: 1_772_000_000 + i,
    direction: i % 2 ? 'in' : 'out',
    token: 'USDC',
    amount: 100,
    counterparty: '0x28c6c06298d514db089934071355e5743bf21d60',
  })),
});

async function collect(fn: (emit: (e: ProgressEvent) => void) => Promise<void>) {
  const evs: ProgressEvent[] = [];
  await fn((e) => evs.push(e));
  return evs;
}

beforeEach(() => {
  vi.mocked(fetchEvm).mockReset();
  vi.mocked(fetchTron).mockReset();
  process.env.ALCHEMY_API_KEY = 'k';
  process.env.TRONGRID_API_KEY = 'k';
});

describe('runWrap', () => {
  it('streams progress per chain, leaves failed chains out, then the result; cached after', async () => {
    vi.mocked(fetchEvm).mockImplementation(async (chain) => {
      if (chain === 'polygon') throw new Error('down');
      return chain === 'base' ? ok('base', 4) : ok(chain, 0);
    });
    const t = { address: W, chains: ['ethereum', 'base', 'arbitrum', 'optimism', 'polygon'] as const };
    const evs = await collect((e) => runWrap({ ...t, chains: [...t.chains] }, 2026, 'UTC', e));
    expect(evs.filter((e) => e.type === 'progress' && e.status === 'started')).toHaveLength(5);
    expect(evs).toContainEqual({ type: 'progress', chain: 'base', status: 'done', transfers: 4 });
    expect(evs).toContainEqual({ type: 'progress', chain: 'polygon', status: 'error' });
    const last = evs.at(-1)!;
    expect(last.type).toBe('result');
    if (last.type === 'result') {
      expect(last.data.chains).toEqual(['base']);
      expect(last.data.totals.transfers).toBe(4);
      expect(last.data.fees.total).toBe(1);
    }
    // partial (polygon failed) → still cached, briefly, so share links work
    expect(await cachedWrap(W, 2026, 'UTC')).not.toBeNull();
  });

  it('caches complete wraps and serves the next request from cache', async () => {
    vi.mocked(fetchTron).mockResolvedValue(ok('tron', 2));
    const t = { address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', chains: ['tron' as const] };
    await collect((e) => runWrap(t, 2026, 'UTC', e));
    expect(fetchTron).toHaveBeenCalledTimes(1);
    const t0 = performance.now();
    const evs = await collect((e) => runWrap(t, 2026, 'UTC', e));
    expect(performance.now() - t0).toBeLessThan(300);
    expect(fetchTron).toHaveBeenCalledTimes(1);
    expect(evs).toHaveLength(1);
    expect(evs[0].type).toBe('result');
    expect(await cachedWrap(t.address, 2026)).not.toBeNull();
  });

  it('no_activity and upstream errors', async () => {
    vi.mocked(fetchTron).mockResolvedValue(ok('tron', 0));
    const quiet = await collect((e) => runWrap({ address: 'TQuiet', chains: ['tron'] }, 2026, 'UTC', e));
    expect(quiet.at(-1)).toEqual({ type: 'error', code: 'no_activity' });
    vi.mocked(fetchTron).mockRejectedValue(new Error('x'));
    const down = await collect((e) => runWrap({ address: 'TDown', chains: ['tron'] }, 2026, 'UTC', e));
    expect(down.at(-1)).toEqual({ type: 'error', code: 'upstream' });
  });

  it('missing key fails that chain only', async () => {
    delete process.env.TRONGRID_API_KEY;
    const evs = await collect((e) => runWrap({ address: 'TNoKey', chains: ['tron'] }, 2026, 'UTC', e));
    expect(evs).toContainEqual({ type: 'progress', chain: 'tron', status: 'error' });
  });
});

describe('resolveTarget', () => {
  it('normalises addresses and resolves ENS once', async () => {
    expect(await resolveTarget('nope')).toBeNull();
    expect(await resolveTarget(W.toUpperCase().replace('0X', '0x'))).toMatchObject({ address: W });
    vi.mocked(resolveEns).mockResolvedValue(W);
    expect(await resolveTarget('wrapped-test.eth')).toEqual({ address: W, ens: 'wrapped-test.eth', chains: expect.any(Array) });
    await resolveTarget('wrapped-test.eth');
    expect(resolveEns).toHaveBeenCalledTimes(1);
    vi.mocked(resolveEns).mockResolvedValue(null);
    expect(await resolveTarget('missing.eth')).toBeNull();
  });
});
