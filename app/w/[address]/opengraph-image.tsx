import { OG_SIZE, shareImage } from '@/components/og';
import { fixtureEnabled, fixtureResult } from '@/lib/fixture';
import { cachedWrap, resolveTarget } from '@/lib/wrap';

export const runtime = 'nodejs';
export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Stablecoin Wrapped share card';

export default async function Image({ params }: { params: Promise<{ address: string }> }) {
  const input = decodeURIComponent((await params).address);
  if (fixtureEnabled()) return shareImage(fixtureResult);
  const target = await resolveTarget(input).catch(() => null);
  const r = target ? await cachedWrap(target.address, Number(process.env.WRAP_DEFAULT_YEAR) || 2026) : null;
  return shareImage(r);
}
