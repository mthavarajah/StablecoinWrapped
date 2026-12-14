import { NextRequest } from 'next/server';
import { fixtureEnabled, runFixture } from '@/lib/fixture';
import { ndjsonStream, NDJSON_HEADERS } from '@/lib/ndjson';
import { allow, clientIp } from '@/lib/ratelimit';
import { detectAddress } from '@/lib/address';
import { chainsFor, wrapQuery } from '@/lib/request';
import { resolveTarget, runWrap } from '@/lib/wrap';

export const runtime = 'nodejs';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = wrapQuery.safeParse({
    address: sp.get('address') ?? '',
    year: sp.get('year') ?? undefined,
    tz: sp.get('tz') ?? undefined,
  });
  if (!parsed.success) return Response.json({ error: 'invalid_address' }, { status: 400 });
  const q = parsed.data;

  if (!(await allow(clientIp(req.headers)))) return Response.json({ error: 'rate_limited' }, { status: 429 });

  if (fixtureEnabled()) {
    const chains = chainsFor(detectAddress(q.address)!);
    return new Response(
      ndjsonStream((emit) => runFixture(chains, emit, q.year)),
      { headers: NDJSON_HEADERS },
    );
  }

  const target = await resolveTarget(q.address);
  if (!target) return Response.json({ error: 'invalid_address' }, { status: 400 });
  return new Response(
    ndjsonStream((emit) => runWrap(target, q.year, q.tz, emit)),
    { headers: NDJSON_HEADERS },
  );
}
