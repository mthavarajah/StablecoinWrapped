import { describe, expect, it } from 'vitest';
import { detectAddress, displayAddress, namehash, toChecksum } from '@/lib/address';

describe('detectAddress', () => {
  it('detects EVM and lowercases it', () => {
    expect(detectAddress('0x7a3f9C21e0b4D58E6A1c3F02b9d7E4a6c815D2e9')).toEqual({
      kind: 'evm',
      address: '0x7a3f9c21e0b4d58e6a1c3f02b9d7e4a6c815d2e9',
    });
  });
  it('detects ENS', () => {
    expect(detectAddress(' Vitalik.eth ')).toEqual({ kind: 'ens', name: 'vitalik.eth' });
  });
  it('detects Tron', () => {
    expect(detectAddress('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t')?.kind).toBe('tron');
  });
  it('detects Solana (32-byte base58)', () => {
    expect(detectAddress('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')?.kind).toBe('solana');
  });
  it.each(['', 'hello', '0x123', '0xZZ3f9c21e0b4d58e6a1c3f02b9d7e4a6c815d2e9', '.eth', 'T123', '1111'])(
    'rejects %j',
    (v) => expect(detectAddress(v)).toBeNull(),
  );
});

describe('checksum + namehash', () => {
  it('EIP-55 vector', () => {
    expect(toChecksum('0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed')).toBe('0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed');
  });
  it('leaves non-EVM untouched', () => {
    expect(displayAddress('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t')).toBe('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t');
  });
  it('EIP-137 vectors', () => {
    expect(namehash('')).toBe('0x' + '0'.repeat(64));
    expect(namehash('eth')).toBe('0x93cdeb708b7545dc668eb9280176169d1c33cfd8ed6f04690a0bcc88a93fc4ae');
    expect(namehash('foo.eth')).toBe('0xde9b09fd7c5f901e23a3f19fecc54828e9c848539801e86591bd9801b019f84f');
  });
});
