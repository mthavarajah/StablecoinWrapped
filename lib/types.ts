export type ChainId = 'ethereum' | 'base' | 'arbitrum' | 'optimism' | 'polygon' | 'solana' | 'tron';

export type Direction = 'in' | 'out' | 'self';

export interface Transfer {
  chain: ChainId;
  hash: string;
  /** unix seconds */
  timestamp: number;
  direction: Direction;
  /** symbol, e.g. 'USDC' */
  token: string;
  /** token units, decimals applied */
  amount: number;
  /** the other address */
  counterparty: string;
}

export interface FeePaid {
  chain: ChainId;
  hash: string;
  timestamp: number;
  native: number;
  usd: number;
}

/** Fee in native units before USD conversion. */
export type RawFee = Omit<FeePaid, 'usd'>;

export interface ProviderResult {
  chain: ChainId;
  transfers: Transfer[];
  fees: RawFee[];
  capped: boolean;
}

export interface TransferView {
  chain: ChainId;
  hash: string;
  timestamp: number;
  token: string;
  amount: number;
  direction: Direction;
  counterparty: string;
  counterpartyLabel?: string;
}

export interface CopyLine {
  title: string;
  sub?: string;
}

export interface StoryCopy {
  intro: CopyLine;
  total: CopyLine;
  coin: CopyLine & { tile: string };
  chains: CopyLine & { tile: string };
  fees: CopyLine;
  biggest: {
    title: string;
    /** text before the counterparty link */
    pre: string;
    /** text after the counterparty link */
    post: string;
  };
  top: CopyLine;
  habits: CopyLine & { short: string };
  archetype: CopyLine;
}

export interface Share<K> {
  key: K;
  usd: number;
  share: number;
}

export interface WrapResult {
  address: string;
  displayAddress: string;
  ens?: string;
  year: number;
  tz: string;
  /** chains with ≥1 transfer */
  chains: ChainId[];
  primaryChain: ChainId;
  /** any chain hit the 10k cap */
  capped: boolean;
  totals: {
    moved: number;
    received: number;
    sent: number;
    transfers: number;
    sentTx: number;
    activeDays: number;
    avgTransfer: number;
    perDay: number;
  };
  /** sorted desc, share 0–100 integers summing to 100 */
  coins: { symbol: string; usd: number; share: number }[];
  chainSplit: { chain: ChainId | 'other'; usd: number; share: number }[];
  fees: { total: number; byChain: { chain: ChainId; usd: number }[]; perTx: number };
  /** 12 entries */
  months: { month: number; usd: number }[];
  /** every day of the year */
  days: { date: string; usd: number; level: 0 | 1 | 2 | 3 | 4 }[];
  /** 24 transfer counts, viewer tz */
  hours: number[];
  peakHour: number;
  biggestDay: { date: string; usd: number; top: TransferView };
  /** top 5 by usd */
  counterparties: { address: string; chain: ChainId; label?: string; usd: number }[];
  /** top 5 transfers by amount */
  largest: TransferView[];
  archetype: { id: string; name: string; description: string };
  copy: StoryCopy;
}

export type ProgressEvent =
  | { type: 'progress'; chain: ChainId; status: 'started' }
  | { type: 'progress'; chain: ChainId; status: 'done'; transfers: number }
  | { type: 'progress'; chain: ChainId; status: 'error' }
  | { type: 'result'; data: WrapResult }
  | { type: 'error'; code: 'no_activity' | 'upstream' | 'invalid_address' | 'rate_limited' };
