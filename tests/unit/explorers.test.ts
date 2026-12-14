import { describe, expect, it } from 'vitest';
import { addressUrl, txUrl } from '@/lib/explorers';

describe('explorers', () => {
  const cases = [
    ['ethereum', 'https://etherscan.io/address/A', 'https://etherscan.io/tx/H'],
    ['base', 'https://basescan.org/address/A', 'https://basescan.org/tx/H'],
    ['arbitrum', 'https://arbiscan.io/address/A', 'https://arbiscan.io/tx/H'],
    ['optimism', 'https://optimistic.etherscan.io/address/A', 'https://optimistic.etherscan.io/tx/H'],
    ['polygon', 'https://polygonscan.com/address/A', 'https://polygonscan.com/tx/H'],
    ['solana', 'https://solscan.io/account/A', 'https://solscan.io/tx/H'],
    ['tron', 'https://tronscan.org/#/address/A', 'https://tronscan.org/#/transaction/H'],
  ] as const;
  it.each(cases)('%s', (chain, a, h) => {
    expect(addressUrl(chain, 'A')).toBe(a);
    expect(txUrl(chain, 'H')).toBe(h);
  });
});
