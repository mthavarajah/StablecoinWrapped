import { NextRequest } from 'next/server';
import { detectAddress } from '@/lib/address';
import { fixtureEnabled, runFixture } from '@/lib/fixture';
import { ndjsonStream, NDJSON_HEADERS } from '@/lib/ndjson';
import { chainsFor, wrapQuery } from '@/lib/request';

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
  const detected = detectAddress(q.address)!;

  if (fixtureEnabled()) {
    return new Response(
      ndjsonStream((emit) => runFixture(chainsFor(detected), emit, q.year)),
      { headers: NDJSON_HEADERS },
    );
  }
  return new Response(
    ndjsonStream(async (emit) => emit({ type: 'error', code: 'upstream' })),
    { headers: NDJSON_HEADERS },
  );
}
