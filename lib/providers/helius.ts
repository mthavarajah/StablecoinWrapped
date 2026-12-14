import { findToken } from '../tokens';
import type { ProviderResult, RawFee, Transfer } from '../types';
import { rpc } from './http';

export const CAP = 10_000;
const P = 'helius';
const PAGE = 1000;

export function heliusUrl(key: string): string {
  return `https://mainnet.helius-rpc.com/?api-key=${key}`;
}

interface TokenBalance {
  accountIndex: number;
  mint: string;
  owner?: string;
  uiTokenAmount: { amount: string; decimals: number };
}

type AccountKey = string | { pubkey: string; signer?: boolean };

export interface HeliusTx {
  blockTime: number | null;
  transaction: { signatures: string[]; message: { accountKeys: AccountKey[] } };
  meta: {
    err: unknown;
    fee: number;
    preTokenBalances?: TokenBalance[];
    postTokenBalances?: TokenBalance[];
  } | null;
}

interface Page {
  data: HeliusTx[];
  paginationToken: string | null;
}

const keyOf = (k: AccountKey) => (typeof k === 'string' ? k : k.pubkey);

/** Net change per (owner, mint) in raw units, for tracked mints only. */
function deltas(tx: HeliusTx): Map<string, Map<string, bigint>> {
  const byOwner = new Map<string, Map<string, bigint>>();
  const add = (b: TokenBalance, sign: 1n | -1n) => {
    if (!b.owner || !findToken('solana', b.mint)) return;
    const m = byOwner.get(b.owner) ?? new Map<string, bigint>();
    m.set(b.mint, (m.get(b.mint) ?? 0n) + sign * BigInt(b.uiTokenAmount.amount));
    byOwner.set(b.owner, m);
  };
  for (const b of tx.meta?.preTokenBalances ?? []) add(b, -1n);
  for (const b of tx.meta?.postTokenBalances ?? []) add(b, 1n);
  return byOwner;
}

/** Stablecoin transfers for `wallet` derived from one transaction's token balance changes. */
export function transfersFromTx(tx: HeliusTx, wallet: string): Transfer[] {
  if (!tx.meta || tx.meta.err || !tx.blockTime) return [];
  const d = deltas(tx);
  const mine = d.get(wallet);
  if (!mine) return [];
  const out: Transfer[] = [];
  for (const [mint, delta] of mine) {
    if (delta === 0n) continue;
    const token = findToken('solana', mint)!;
    // counterparty: the other owner with the largest opposite-signed change of the same mint
    let cp = '';
    let best = 0n;
    for (const [owner, m] of d) {
      if (owner === wallet) continue;
      const v = m.get(mint) ?? 0n;
      if ((delta > 0n ? v < 0n : v > 0n) && (v < 0n ? -v : v) > best) {
        best = v < 0n ? -v : v;
        cp = owner;
      }
    }
    const abs = delta < 0n ? -delta : delta;
    const scale = 10n ** BigInt(token.decimals);
    out.push({
      chain: 'solana',
      hash: tx.transaction.signatures[0],
      timestamp: tx.blockTime,
      direction: delta > 0n ? 'in' : 'out',
      token: token.symbol,
      amount: Number(abs / scale) + Number(abs % scale) / Number(scale),
      counterparty: cp || mint,
    });
  }
  return out;
}

export async function fetchSolana(
  address: string,
  range: { start: number; end: number },
  apiKey: string,
  cap = CAP,
): Promise<ProviderResult> {
  const url = heliusUrl(apiKey);
  const transfers: Transfer[] = [];
  const fees: RawFee[] = [];
  let token: string | null = null;
  let capped = false;
  do {
    const page: Page = await rpc<Page>(P, url, 'getTransactionsForAddress', [
      address,
      {
        transactionDetails: 'full',
        sortOrder: 'desc',
        limit: PAGE,
        encoding: 'jsonParsed',
        maxSupportedTransactionVersion: 1,
        ...(token ? { paginationToken: token } : {}),
        filters: {
          blockTime: { gte: range.start, lte: range.end },
          status: 'succeeded',
          tokenAccounts: 'balanceChanged',
        },
      },
    ]);
    for (const tx of page.data) {
      const ts = transfersFromTx(tx, address);
      if (!ts.length) continue;
      transfers.push(...ts);
      const payer = keyOf(tx.transaction.message.accountKeys[0]);
      if (payer === address && tx.meta) {
        fees.push({ chain: 'solana', hash: ts[0].hash, timestamp: ts[0].timestamp, native: tx.meta.fee / 1e9 });
      }
      if (transfers.length >= cap) break;
    }
    token = page.paginationToken;
    if (transfers.length >= cap) {
      capped = Boolean(token) || transfers.length > cap;
      break;
    }
  } while (token);
  return { chain: 'solana', transfers: transfers.slice(0, cap), fees, capped };
}
