import { cache } from '../cache';
import { CHAINS } from '../chains';
import { findToken, tokensFor } from '../tokens';
import type { ChainId, ProviderResult, RawFee, Transfer } from '../types';
import { rpc, rpcBatch } from './http';

export const CAP = 10_000;
const P = 'alchemy';

export function alchemyUrl(chain: ChainId, key: string): string {
  return `https://${CHAINS[chain].alchemy}.g.alchemy.com/v2/${key}`;
}

interface Block {
  number: string;
  timestamp: string;
}

async function blockAt(url: string, n: number | 'latest'): Promise<{ n: number; ts: number }> {
  const b = await rpc<Block>(P, url, 'eth_getBlockByNumber', [n === 'latest' ? n : '0x' + n.toString(16), false]);
  return { n: parseInt(b.number, 16), ts: parseInt(b.timestamp, 16) };
}

/** First block with timestamp ≥ ts (interpolation + binary search). Past answers are cached forever. */
export async function firstBlockAtOrAfter(
  chain: ChainId,
  url: string,
  ts: number,
  latest: { n: number; ts: number },
): Promise<number> {
  if (ts > latest.ts) return latest.n + 1;
  const key = `block:${chain}:${ts}`;
  const c = cache();
  const hit = await c.get<number>(key);
  if (hit !== null) return hit;
  let lo = { n: 0, ts: 0 };
  let hi = latest;
  const first = await blockAt(url, 1);
  lo = { n: 1, ts: first.ts };
  if (ts <= lo.ts) return 1;
  while (hi.n - lo.n > 1) {
    // interpolate, but keep the probe strictly inside (lo, hi) and bias toward bisection when it stalls
    const frac = (ts - lo.ts) / Math.max(1, hi.ts - lo.ts);
    let mid = Math.round(lo.n + frac * (hi.n - lo.n));
    if (hi.n - lo.n < 64 || mid <= lo.n || mid >= hi.n) mid = Math.floor((lo.n + hi.n) / 2);
    const b = await blockAt(url, mid);
    if (b.ts >= ts) hi = b;
    else lo = b;
  }
  await c.set(key, hi.n);
  return hi.n;
}

interface AssetTransfer {
  uniqueId: string;
  hash: string;
  from: string;
  to: string | null;
  rawContract: { address: string | null; value: string | null; decimal: string | null };
  metadata?: { blockTimestamp: string };
}

interface TransfersPage {
  transfers: AssetTransfer[];
  pageKey?: string;
}

/** Follows pageKey (newest first) until done or `cap` transfers. */
async function collect(
  url: string,
  base: Record<string, unknown>,
  cap: number,
): Promise<{ items: AssetTransfer[]; more: boolean }> {
  const items: AssetTransfer[] = [];
  let pageKey: string | undefined;
  do {
    const page = await rpc<TransfersPage>(P, url, 'alchemy_getAssetTransfers', [
      { ...base, ...(pageKey ? { pageKey } : {}) },
    ]);
    items.push(...page.transfers);
    pageKey = page.pageKey;
  } while (pageKey && items.length < cap);
  return { items: items.slice(0, cap), more: Boolean(pageKey) || items.length > cap };
}

export function toUnits(raw: string | null, decimals: number): number {
  if (!raw) return 0;
  const v = BigInt(raw);
  const d = 10n ** BigInt(decimals);
  return Number(v / d) + Number(v % d) / Number(d);
}

interface Receipt {
  transactionHash: string;
  from: string;
  gasUsed: string;
  effectiveGasPrice?: string;
  l1Fee?: string;
}

/** Fee in wei: gasUsed × effectiveGasPrice (+ l1Fee on OP-stack chains). */
export function receiptFeeWei(r: Receipt): bigint {
  const gas = BigInt(r.gasUsed) * BigInt(r.effectiveGasPrice ?? '0x0');
  return gas + (r.l1Fee ? BigInt(r.l1Fee) : 0n);
}

export async function fetchEvm(
  chain: ChainId,
  address: string,
  range: { start: number; end: number },
  apiKey: string,
  cap = CAP,
): Promise<ProviderResult> {
  const url = alchemyUrl(chain, apiKey);
  const wallet = address.toLowerCase();
  const contracts = tokensFor(chain).map((t) => t.address);
  if (!contracts.length) return { chain, transfers: [], fees: [], capped: false };

  const latest = await blockAt(url, 'latest');
  const [fromN, toN] = await Promise.all([
    firstBlockAtOrAfter(chain, url, range.start, latest),
    firstBlockAtOrAfter(chain, url, range.end + 1, latest),
  ]);
  const toBlock = Math.min(toN - 1, latest.n);
  if (toBlock < fromN) return { chain, transfers: [], fees: [], capped: false };

  const base = {
    fromBlock: '0x' + fromN.toString(16),
    toBlock: '0x' + toBlock.toString(16),
    category: ['erc20'],
    contractAddresses: contracts,
    withMetadata: true,
    excludeZeroValue: true,
    maxCount: '0x3e8',
    order: 'desc',
  };
  const [out, inn] = await Promise.all([
    collect(url, { ...base, fromAddress: wallet }, cap),
    collect(url, { ...base, toAddress: wallet }, cap),
  ]);

  const seen = new Map<string, Transfer>();
  for (const t of [...out.items, ...inn.items]) {
    if (seen.has(t.uniqueId) || !t.rawContract.address) continue;
    const token = findToken(chain, t.rawContract.address);
    if (!token) continue;
    const from = t.from.toLowerCase();
    const to = (t.to ?? '').toLowerCase();
    const direction = from === wallet && to === wallet ? 'self' : from === wallet ? 'out' : 'in';
    seen.set(t.uniqueId, {
      chain,
      hash: t.hash,
      timestamp: Math.floor(Date.parse(t.metadata?.blockTimestamp ?? '') / 1000),
      direction,
      token: token.symbol,
      amount: toUnits(t.rawContract.value, token.decimals),
      counterparty: direction === 'in' ? from : to,
    });
  }
  const all = [...seen.values()].sort((a, b) => b.timestamp - a.timestamp);
  const transfers = all.slice(0, cap);
  const capped = out.more || inn.more || all.length > cap;

  // fees for transactions the wallet itself sent
  const sentHashes = [...new Set(transfers.filter((t) => t.direction !== 'in').map((t) => t.hash))];
  const tsByHash = new Map(transfers.map((t) => [t.hash, t.timestamp]));
  const fees: RawFee[] = [];
  const batches: string[][] = [];
  for (let i = 0; i < sentHashes.length; i += 50) batches.push(sentHashes.slice(i, i + 50));
  const results = await Promise.all(
    batches.map((b) =>
      rpcBatch<Receipt>(
        P,
        url,
        b.map((h) => ({ method: 'eth_getTransactionReceipt', params: [h] })),
      ),
    ),
  );
  for (const r of results.flat()) {
    if (!r || r.from.toLowerCase() !== wallet) continue;
    fees.push({
      chain,
      hash: r.transactionHash,
      timestamp: tsByHash.get(r.transactionHash) ?? 0,
      native: toUnits('0x' + receiptFeeWei(r).toString(16), 18),
    });
  }
  return { chain, transfers, fees, capped };
}

/** ENS name → address via the ENS registry on Ethereum mainnet. */
export async function resolveEns(name: string, apiKey: string, node: string): Promise<string | null> {
  const url = alchemyUrl('ethereum', apiKey);
  const REGISTRY = '0x00000000000C2E074eC69A0dFb2997BA6C7d2e1e';
  const resolverHex = await rpc<string>(P, url, 'eth_call', [
    { to: REGISTRY, data: '0x0178b8bf' + node.slice(2) },
    'latest',
  ]);
  const resolver = '0x' + resolverHex.slice(-40);
  if (/^0x0{40}$/.test(resolver)) return null;
  const addrHex = await rpc<string>(P, url, 'eth_call', [{ to: resolver, data: '0x3b3b57de' + node.slice(2) }, 'latest']);
  const addr = '0x' + addrHex.slice(-40);
  return /^0x0{40}$/.test(addr) || addrHex === '0x' ? null : addr.toLowerCase();
}
