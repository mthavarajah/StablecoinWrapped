import raw from '@/data/tokens.json';
import type { ChainId } from './types';

export interface TokenInfo {
  chain: ChainId;
  symbol: string;
  address: string;
  decimals: number;
  source: string;
}

export const TOKENS = raw as TokenInfo[];

const key = (chain: ChainId, address: string) =>
  `${chain}:${chain === 'solana' || chain === 'tron' ? address : address.toLowerCase()}`;

const INDEX = new Map(TOKENS.map((t) => [key(t.chain, t.address), t]));

export function tokensFor(chain: ChainId): TokenInfo[] {
  return TOKENS.filter((t) => t.chain === chain);
}

export function findToken(chain: ChainId, address: string): TokenInfo | undefined {
  return INDEX.get(key(chain, address));
}
