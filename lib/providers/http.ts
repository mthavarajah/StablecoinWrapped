import pLimit from 'p-limit';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export interface FetchOpts extends RequestInit {
  timeoutMs?: number;
  retries?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Exponential backoff with full jitter: base 400 ms, doubling. Overridable for tests. */
export const backoff = { baseMs: 400 };
const delay = (attempt: number) => Math.random() * backoff.baseMs * 2 ** attempt + backoff.baseMs / 2;

/** fetch with a 15 s timeout and 3 retries on network errors, 429 and 5xx. */
export async function fetchWithRetry(url: string, opts: FetchOpts = {}): Promise<Response> {
  const { timeoutMs = 15_000, retries = 3, ...init } = opts;
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if (res.status === 429 || res.status >= 500) {
        lastErr = new HttpError(res.status, `HTTP ${res.status}`);
      } else if (!res.ok) {
        throw new HttpError(res.status, `HTTP ${res.status}`);
      } else {
        return res;
      }
    } catch (e) {
      if (e instanceof HttpError && e.status < 500 && e.status !== 429) throw e;
      lastErr = e;
    }
    if (attempt < retries) await sleep(delay(attempt));
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

export async function fetchJson<T>(url: string, opts: FetchOpts = {}): Promise<T> {
  const res = await fetchWithRetry(url, opts);
  return (await res.json()) as T;
}

/** One limiter per provider: at most 8 requests in flight. */
const limiters = new Map<string, ReturnType<typeof pLimit>>();
export function limiter(provider: string): ReturnType<typeof pLimit> {
  let l = limiters.get(provider);
  if (!l) {
    l = pLimit(8);
    limiters.set(provider, l);
  }
  return l;
}

export interface JsonRpcResponse<T> {
  id?: number;
  result?: T;
  error?: { code: number; message: string };
}

/** Single JSON-RPC call through the provider's limiter. */
export async function rpc<T>(provider: string, url: string, method: string, params: unknown[]): Promise<T> {
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params });
  const j = await limiter(provider)(() =>
    fetchJson<JsonRpcResponse<T>>(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body }),
  );
  if (j.error) throw new Error(`${method}: ${j.error.message}`);
  return j.result as T;
}

/** JSON-RPC batch; results returned in request order. */
export async function rpcBatch<T>(
  provider: string,
  url: string,
  calls: { method: string; params: unknown[] }[],
): Promise<(T | null)[]> {
  const body = JSON.stringify(calls.map((c, i) => ({ jsonrpc: '2.0', id: i, ...c })));
  const res = await limiter(provider)(() =>
    fetchJson<JsonRpcResponse<T>[]>(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body }),
  );
  const out: (T | null)[] = calls.map(() => null);
  for (const r of res) if (typeof r.id === 'number' && r.result !== undefined) out[r.id] = r.result;
  return out;
}
