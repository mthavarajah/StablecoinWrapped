import bs58 from 'bs58';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

export type DetectedAddress =
  | { kind: 'evm'; address: string }
  | { kind: 'ens'; name: string }
  | { kind: 'tron'; address: string }
  | { kind: 'solana'; address: string };

const EVM_RE = /^0x[a-fA-F0-9]{40}$/;
const TRON_RE = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
const B58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const ENS_RE = /^([a-z0-9-_]+\.)+eth$/;

export function detectAddress(raw: string): DetectedAddress | null {
  const input = raw.trim();
  if (!input) return null;
  if (EVM_RE.test(input)) return { kind: 'evm', address: input.toLowerCase() };
  const lower = input.toLowerCase();
  if (lower.endsWith('.eth') && ENS_RE.test(lower) && lower.length <= 255) return { kind: 'ens', name: lower };
  if (TRON_RE.test(input)) return { kind: 'tron', address: input };
  if (B58_RE.test(input)) {
    try {
      if (bs58.decode(input).length === 32) return { kind: 'solana', address: input };
    } catch {
      return null;
    }
  }
  return null;
}

/** EIP-55 mixed-case checksum. */
export function toChecksum(address: string): string {
  const a = address.toLowerCase().replace(/^0x/, '');
  const hash = bytesToHex(keccak_256(utf8ToBytes(a)));
  let out = '0x';
  for (let i = 0; i < a.length; i++) out += parseInt(hash[i], 16) >= 8 ? a[i].toUpperCase() : a[i];
  return out;
}

/** Display form: checksummed for EVM, unchanged otherwise. */
export function displayAddress(address: string): string {
  return EVM_RE.test(address) ? toChecksum(address) : address;
}

/** ENS namehash (EIP-137). Input must already be lowercase. */
export function namehash(name: string): string {
  let node = new Uint8Array(32);
  if (name) {
    for (const label of name.split('.').reverse()) {
      const labelHash = keccak_256(utf8ToBytes(label));
      const buf = new Uint8Array(64);
      buf.set(node, 0);
      buf.set(labelHash, 32);
      node = keccak_256(buf);
    }
  }
  return '0x' + bytesToHex(node);
}
