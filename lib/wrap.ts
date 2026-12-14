import { detectAddress, displayAddress, namehash } from './address';
import { cache, wrapKey } from './cache';
import { priceFees } from './prices';
import { fetchEvm, resolveEns } from './providers/alchemy';
import { fetchSolana } from './providers/helius';
import { fetchTron } from './providers/trongrid';
import { chainsFor } from './request';
import { computeWrap } from './stats';
import { yearRange } from './time';
import type { ChainId, ProgressEvent, ProviderResult, WrapResult } from './types';

const DAY = 24 * 60 * 60;
const PARTIAL_TTL = 10 * 60;
/** Per-chain budget so one slow provider can't sink the whole request. */
export const CHAIN_BUDGET_MS = Number(process.env.WRAP_CHAIN_BUDGET_MS ?? 50_000);

export interface Target {
  address: string;
  ens?: string;
  chains: ChainId[];
}

/** Normalises the input; resolves ENS (cached 24 h). null → not a usable address. */
export async function resolveTarget(input: string): Promise<Target | null> {
  const d = detectAddress(input);
  if (!d) return null;
  if (d.kind !== 'ens') return { address: d.address, chains: chainsFor(d) };
  const c = cache();
  const key = `ens:${d.name}`;
  let address = await c.get<string>(key);
  if (!address) {
    const k = process.env.ALCHEMY_API_KEY;
    if (!k) return null;
    address = await resolveEns(d.name, k, namehash(d.name)).catch(() => null);
    if (!address) return null;
    await c.set(key, address, DAY);
  }
  return { address, ens: d.name, chains: chainsFor(d) };
}

function fetchChain(chain: ChainId, address: string, range: { start: number; end: number }): Promise<ProviderResult> {
  const key = (name: string) => {
    const v = process.env[name];
    if (!v) throw new Error(`${name} missing`);
    return v;
  };
  const work =
    chain === 'solana'
      ? fetchSolana(address, range, key('HELIUS_API_KEY'))
      : chain === 'tron'
        ? fetchTron(address, range, key('TRONGRID_API_KEY'))
        : fetchEvm(chain, address, range, key('ALCHEMY_API_KEY'));
  return Promise.race([
    work,
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error('chain budget exceeded')), CHAIN_BUDGET_MS)),
  ]);
}

export async function cachedWrap(address: string, year: number, tz?: string): Promise<WrapResult | null> {
  const c = cache();
  return tz ? c.get<WrapResult>(wrapKey(address, year, tz)) : c.get<WrapResult>(wrapKey(address, year, 'latest'));
}

/** Runs the full wrap, emitting progress; caches the result for 24 h. */
export async function runWrap(
  t: Target,
  year: number,
  tz: string,
  emit: (ev: ProgressEvent) => void,
): Promise<void> {
  const c = cache();
  const hit = await c.get<WrapResult>(wrapKey(t.address, year, tz));
  if (hit) {
    emit({ type: 'result', data: hit });
    return;
  }
  const range = yearRange(year, tz);
  for (const chain of t.chains) emit({ type: 'progress', chain, status: 'started' });
  const settled = await Promise.allSettled(
    t.chains.map(async (chain) => {
      try {
        const r = await fetchChain(chain, t.address, range);
        emit({ type: 'progress', chain, status: 'done', transfers: r.transfers.length });
        return r;
      } catch (e) {
        console.error(`[wrap] ${chain} failed:`, (e as Error).message);
        emit({ type: 'progress', chain, status: 'error' });
        throw e;
      }
    }),
  );
  const ok = settled.flatMap((s) => (s.status === 'fulfilled' ? [s.value] : []));
  if (!ok.length) {
    emit({ type: 'error', code: 'upstream' });
    return;
  }
  const fees = await priceFees(ok.flatMap((r) => r.fees));
  const result = computeWrap({
    address: t.address,
    displayAddress: displayAddress(t.address),
    ens: t.ens,
    year,
    tz,
    transfers: ok.flatMap((r) => r.transfers),
    fees,
    capped: ok.some((r) => r.capped),
  });
  if (!result) {
    emit({ type: 'error', code: 'no_activity' });
    return;
  }
  // complete wraps keep for a day; partial ones (a chain failed) only briefly, so that chain is retried soon
  const ttl = ok.length === t.chains.length ? DAY : PARTIAL_TTL;
  await Promise.all([c.set(wrapKey(t.address, year, tz), result, ttl), c.set(wrapKey(t.address, year, 'latest'), result, ttl)]);
  emit({ type: 'result', data: result });
}
