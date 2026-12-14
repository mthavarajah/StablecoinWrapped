import { Ratelimit } from '@upstash/ratelimit';
import { redisClient } from './cache';

let rl: Ratelimit | null | undefined;

/** 10 requests / minute / IP, sliding window. Disabled (always allowed) without Redis. */
export async function allow(ip: string): Promise<boolean> {
  if (rl === undefined) {
    const r = redisClient();
    rl = r ? new Ratelimit({ redis: r, limiter: Ratelimit.slidingWindow(10, '1 m'), prefix: 'rl:wrap' }) : null;
  }
  if (!rl) return true;
  try {
    return (await rl.limit(ip)).success;
  } catch {
    return true;
  }
}

export function clientIp(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',')[0].trim() || headers.get('x-real-ip') || 'anon';
}
