import { describe, expect, it } from 'vitest';
import { CHAINS } from '@/lib/chains';
import { findToken, TOKENS, tokensFor } from '@/lib/tokens';
import { LABELS, labelFor } from '@/lib/labels';

const TRACKED = ['USDC', 'USDT', 'DAI', 'USDS', 'PYUSD', 'RLUSD', 'FDUSD', 'USDe'];

describe('data/tokens.json', () => {
  it.each(TOKENS.map((t) => [`${t.chain} ${t.symbol} ${t.address}`, t] as const))('%s is sourced and valid', (_, t) => {
    expect(t.source).toMatch(/^https:\/\/[^\s]+$/);
    expect(Object.keys(CHAINS)).toContain(t.chain);
    expect(TRACKED).toContain(t.symbol);
    expect(Number.isInteger(t.decimals)).toBe(true);
    if (CHAINS[t.chain].kind === 'evm') expect(t.address).toMatch(/^0x[0-9a-fA-F]{40}$/);
  });
  it('has no duplicates', () => {
    const keys = TOKENS.map((t) => `${t.chain}:${t.address.toLowerCase()}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('indexes case-insensitively on EVM', () => {
    expect(findToken('ethereum', '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48')?.symbol).toBe('USDC');
    expect(tokensFor('tron').map((t) => t.symbol)).toEqual(['USDT']);
  });
});

describe('data/labels.json', () => {
  it.each(LABELS.map((l) => [`${l.chain} ${l.name} ${l.address}`, l] as const))('%s is sourced', (_, l) => {
    expect(l.source).toMatch(/^https:\/\/[^\s]+$/);
    expect(l.name.length).toBeGreaterThan(0);
    expect(Object.keys(CHAINS)).toContain(l.chain);
  });
  it('looks up labels', () => {
    expect(labelFor('ethereum', '0x28c6c06298d514db089934071355e5743bf21d60')).toBe('Binance');
    expect(labelFor('ethereum', '0x0000000000000000000000000000000000000001')).toBeUndefined();
  });
});
