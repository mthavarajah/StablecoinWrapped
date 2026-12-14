import { tokensFor } from '../tokens';
import type { ProviderResult, RawFee, Transfer } from '../types';
import { fetchJson, limiter } from './http';

export const CAP = 10_000;
const BASE = 'https://api.trongrid.io';

const headers = (key: string) => ({ 'TRON-PRO-API-KEY': key, accept: 'application/json' });
const get = <T>(url: string, key: string) => limiter('trongrid')(() => fetchJson<T>(url, { headers: headers(key) }));

interface Trc20Tx {
  transaction_id: string;
  token_info: { address: string; decimals: number; symbol: string };
  block_timestamp: number;
  from: string;
  to: string;
  type?: string;
  value: string;
}
interface Trc20Page {
  data: Trc20Tx[];
  meta?: { fingerprint?: string };
}

export interface TronTx {
  txID: string;
  block_timestamp: number;
  net_fee?: number;
  energy_fee?: number;
  ret?: { fee?: number }[];
}
interface TxPage {
  data: TronTx[];
  meta?: { fingerprint?: string };
}

/** Burned TRX for a transaction in sun: bandwidth + energy fees (or the total `ret.fee` if larger). */
export function tronFeeSun(t: TronTx): number {
  return Math.max(t.ret?.[0]?.fee ?? 0, (t.net_fee ?? 0) + (t.energy_fee ?? 0));
}

function units(raw: string, decimals: number): number {
  const v = BigInt(raw);
  const d = 10n ** BigInt(decimals);
  return Number(v / d) + Number(v % d) / Number(d);
}

export async function fetchTron(
  address: string,
  range: { start: number; end: number },
  apiKey: string,
  cap = CAP,
): Promise<ProviderResult> {
  const window = `min_timestamp=${range.start * 1000}&max_timestamp=${range.end * 1000 + 999}`;
  const transfers: Transfer[] = [];
  let capped = false;
  for (const token of tokensFor('tron')) {
    let fp: string | undefined;
    do {
      const url =
        `${BASE}/v1/accounts/${address}/transactions/trc20?only_confirmed=true&limit=200&${window}` +
        `&contract_address=${token.address}&order_by=block_timestamp,desc` +
        (fp ? `&fingerprint=${encodeURIComponent(fp)}` : '');
      const page = await get<Trc20Page>(url, apiKey);
      for (const t of page.data ?? []) {
        if (t.type && t.type !== 'Transfer') continue;
        const direction = t.from === address && t.to === address ? 'self' : t.from === address ? 'out' : 'in';
        transfers.push({
          chain: 'tron',
          hash: t.transaction_id,
          timestamp: Math.floor(t.block_timestamp / 1000),
          direction,
          token: token.symbol,
          amount: units(t.value, token.decimals),
          counterparty: direction === 'in' ? t.from : t.to,
        });
      }
      fp = page.meta?.fingerprint;
      if (transfers.length >= cap) {
        capped = Boolean(fp) || transfers.length > cap;
        break;
      }
    } while (fp);
  }
  transfers.sort((a, b) => b.timestamp - a.timestamp);
  const kept = transfers.slice(0, cap);

  // Fees: the wallet's own outgoing transactions in the window, 200 per page.
  const sent = new Set(kept.filter((t) => t.direction !== 'in').map((t) => t.hash));
  const tsByHash = new Map(kept.map((t) => [t.hash, t.timestamp]));
  const fees: RawFee[] = [];
  if (sent.size) {
    let fp: string | undefined;
    let found = 0;
    do {
      const url =
        `${BASE}/v1/accounts/${address}/transactions?only_confirmed=true&only_from=true&limit=200&${window}` +
        (fp ? `&fingerprint=${encodeURIComponent(fp)}` : '');
      const page = await get<TxPage>(url, apiKey);
      for (const t of page.data ?? []) {
        if (!sent.has(t.txID)) continue;
        found++;
        fees.push({ chain: 'tron', hash: t.txID, timestamp: tsByHash.get(t.txID) ?? 0, native: tronFeeSun(t) / 1e6 });
      }
      fp = page.meta?.fingerprint;
    } while (fp && found < sent.size);
  }
  return { chain: 'tron', transfers: kept, fees, capped };
}
