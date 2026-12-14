import type { ChainId } from './types';

export interface ChainInfo {
  id: ChainId;
  name: string;
  kind: 'evm' | 'solana' | 'tron';
  /** Alchemy network slug for EVM chains */
  alchemy?: string;
  native: { symbol: string; decimals: number; llamaId: string };
  explorer: { address: string; tx: string };
}

export const CHAINS: Record<ChainId, ChainInfo> = {
  ethereum: {
    id: 'ethereum',
    name: 'Ethereum',
    kind: 'evm',
    alchemy: 'eth-mainnet',
    native: { symbol: 'ETH', decimals: 18, llamaId: 'coingecko:ethereum' },
    explorer: { address: 'https://etherscan.io/address/', tx: 'https://etherscan.io/tx/' },
  },
  base: {
    id: 'base',
    name: 'Base',
    kind: 'evm',
    alchemy: 'base-mainnet',
    native: { symbol: 'ETH', decimals: 18, llamaId: 'coingecko:ethereum' },
    explorer: { address: 'https://basescan.org/address/', tx: 'https://basescan.org/tx/' },
  },
  arbitrum: {
    id: 'arbitrum',
    name: 'Arbitrum',
    kind: 'evm',
    alchemy: 'arb-mainnet',
    native: { symbol: 'ETH', decimals: 18, llamaId: 'coingecko:ethereum' },
    explorer: { address: 'https://arbiscan.io/address/', tx: 'https://arbiscan.io/tx/' },
  },
  optimism: {
    id: 'optimism',
    name: 'Optimism',
    kind: 'evm',
    alchemy: 'opt-mainnet',
    native: { symbol: 'ETH', decimals: 18, llamaId: 'coingecko:ethereum' },
    explorer: {
      address: 'https://optimistic.etherscan.io/address/',
      tx: 'https://optimistic.etherscan.io/tx/',
    },
  },
  polygon: {
    id: 'polygon',
    name: 'Polygon',
    kind: 'evm',
    alchemy: 'polygon-mainnet',
    native: { symbol: 'POL', decimals: 18, llamaId: 'coingecko:polygon-ecosystem-token' },
    explorer: { address: 'https://polygonscan.com/address/', tx: 'https://polygonscan.com/tx/' },
  },
  solana: {
    id: 'solana',
    name: 'Solana',
    kind: 'solana',
    native: { symbol: 'SOL', decimals: 9, llamaId: 'coingecko:solana' },
    explorer: { address: 'https://solscan.io/account/', tx: 'https://solscan.io/tx/' },
  },
  tron: {
    id: 'tron',
    name: 'Tron',
    kind: 'tron',
    native: { symbol: 'TRX', decimals: 6, llamaId: 'coingecko:tron' },
    explorer: { address: 'https://tronscan.org/#/address/', tx: 'https://tronscan.org/#/transaction/' },
  },
};

/** Display and iteration order. */
export const CHAIN_ORDER: ChainId[] = ['ethereum', 'base', 'arbitrum', 'optimism', 'polygon', 'solana', 'tron'];

export const EVM_CHAINS: ChainId[] = CHAIN_ORDER.filter((c) => CHAINS[c].kind === 'evm');

export function chainName(chain: ChainId | 'other'): string {
  return chain === 'other' ? 'Other' : CHAINS[chain].name;
}

/** Colours used for chain bars and bubbles, in rank order (from the reference). */
export const RANK_BG = ['#0d0d10', '#2f3dff', '#f4f1ea', '#ff5a36', '#c6ff3a'];
export const RANK_FG = ['#f4f1ea', '#f4f1ea', '#0d0d10', '#0d0d10', '#0d0d10'];

/** Coin bar colours (reference palette). */
export const COIN_COLORS: Record<string, string> = {
  USDC: '#2f3dff',
  USDT: '#3fbf8f',
  PYUSD: '#ff9ad5',
  DAI: '#ffd23f',
  USDS: '#7fd4ff',
  RLUSD: '#ff5a36',
  FDUSD: '#c6ff3a',
  USDe: '#f4f1ea',
  Other: '#3a3a44',
};

export function coinColor(symbol: string): string {
  return COIN_COLORS[symbol] ?? '#3a3a44';
}
