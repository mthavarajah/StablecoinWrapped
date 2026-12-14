import { CHAINS } from './chains';
import type { ChainId } from './types';

export function addressUrl(chain: ChainId, address: string): string {
  return CHAINS[chain].explorer.address + address;
}

export function txUrl(chain: ChainId, hash: string): string {
  return CHAINS[chain].explorer.tx + hash;
}
