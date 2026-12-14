import { NextRequest } from 'next/server';
import { shareImage } from '@/components/og';
import { fixtureEnabled, fixtureResult } from '@/lib/fixture';
import { parseYear } from '@/lib/year';
import { cachedWrap, resolveTarget } from '@/lib/wrap';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const year = parseYear(sp.get('year'));
  const headers = { 'Content-Disposition': `attachment; filename="stablecoin-wrapped-${year}.png"` };
  if (fixtureEnabled()) return shareImage({ ...fixtureResult, year }, headers);
  const target = await resolveTarget(sp.get('address') ?? '').catch(() => null);
  const r = target ? await cachedWrap(target.address, year) : null;
  return shareImage(r, headers);
}
