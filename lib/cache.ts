import { Redis } from '@upstash/redis';

export interface Cache {
  get<T>(key: string): Promise<T | null>;
  /** ttlSeconds omitted → no expiry */
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
}

let redis: Redis | null | undefined;

export function redisClient(): Redis | null {
  if (redis !== undefined) return redis;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  redis = url && token ? new Redis({ url, token }) : null;
  return redis;
}

const mem = new Map<string, { v: unknown; exp: number }>();
const MEM_MAX = 5000;

export const memoryCache: Cache = {
  async get<T>(key: string) {
    const e = mem.get(key);
    if (!e) return null;
    if (e.exp && e.exp < Date.now()) {
      mem.delete(key);
      return null;
    }
    return e.v as T;
  },
  async set<T>(key: string, value: T, ttl?: number) {
    if (mem.size >= MEM_MAX) mem.delete(mem.keys().next().value as string);
    mem.set(key, { v: value, exp: ttl ? Date.now() + ttl * 1000 : 0 });
  },
};

const redisCache = (r: Redis): Cache => ({
  async get<T>(key: string) {
    try {
      return ((await r.get<T>(key)) ?? null) as T | null;
    } catch {
      return memoryCache.get<T>(key);
    }
  },
  async set<T>(key: string, value: T, ttl?: number) {
    try {
      if (ttl) await r.set(key, value, { ex: ttl });
      else await r.set(key, value);
    } catch {
      await memoryCache.set(key, value, ttl);
    }
  },
});

/** Redis when configured, otherwise an in-memory Map (local dev). */
export function cache(): Cache {
  const r = redisClient();
  return r ? redisCache(r) : memoryCache;
}

export function wrapKey(address: string, year: number, tz: string): string {
  return `wrap:v1:${address}:${year}:${tz}`;
}
