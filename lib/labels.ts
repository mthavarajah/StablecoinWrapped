import raw from '@/data/labels.json';
import type { ChainId } from './types';

export interface LabelInfo {
  chain: ChainId;
  address: string;
  name: string;
  source: string;
}

export const LABELS = raw as LabelInfo[];

const norm = (chain: ChainId, a: string) => (chain === 'solana' || chain === 'tron' ? a : a.toLowerCase());
const INDEX = new Map(LABELS.map((l) => [`${l.chain}:${norm(l.chain, l.address)}`, l.name]));

export function labelFor(chain: ChainId, address: string): string | undefined {
  return INDEX.get(`${chain}:${norm(chain, address)}`);
}
