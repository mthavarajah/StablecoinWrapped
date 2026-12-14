import { chainName } from '@/lib/chains';
import { count, fee, money, shortAddress } from '@/lib/format';
import { transferCount } from '@/lib/copy';
import type { WrapResult } from '@/lib/types';

/** The six share-card stats, in reference order. */
export function shareStats(r: WrapResult): [string, string][] {
  return [
    ['Moved', money(r.totals.moved)],
    ['Fees', fee(r.fees.total)],
    ['Top coin', r.coins[0]?.symbol ?? '—'],
    ['Home chain', chainName(r.primaryChain)],
    ['Transfers', r.capped ? transferCount(r.totals.transfers, true) : count(r.totals.transfers)],
    ['Archetype', r.archetype.name.replace(/^The /, '')],
  ];
}

const C = { ink: '#0d0d10', paper: '#f4f1ea', cobalt: '#2f3dff', muted: '#55524c' };

/** 1200×630 share image (Satori-compatible inline styles). `r` missing → generic branded card. */
export function ShareCardImage({ r }: { r?: WrapResult | null }) {
  if (!r) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 80,
          background: C.cobalt,
          color: C.paper,
          fontFamily: 'Archivo',
        }}
      >
        <div style={{ fontSize: 120, fontWeight: 900, lineHeight: 0.92, letterSpacing: '-0.03em' }}>
          Stablecoin
        </div>
        <div
          style={{ fontSize: 120, fontWeight: 900, lineHeight: 0.92, letterSpacing: '-0.03em', color: '#c6ff3a' }}
        >
          Wrapped.
        </div>
      </div>
    );
  }
  const stats = shareStats(r);
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: C.cobalt,
        fontFamily: 'Inter',
      }}
    >
      <div
        style={{
          width: 1040,
          display: 'flex',
          flexDirection: 'column',
          background: C.paper,
          color: C.ink,
          borderRadius: 40,
          padding: '48px 56px',
        }}
      >
        <div style={{ fontFamily: 'Archivo', fontWeight: 900, fontSize: 72, lineHeight: 1, letterSpacing: '-0.02em' }}>
          {`My ${r.year}, wrapped.`}
        </div>
        <div style={{ fontSize: 24, color: C.muted, marginTop: 10, fontWeight: 600 }}>
          {`${r.ens ?? shortAddress(r.displayAddress)} · Stablecoin Wrapped`}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 28 }}>
          {stats.map(([k, v]) => (
            <div
              key={k}
              style={{ width: '33.33%', display: 'flex', flexDirection: 'column', marginTop: 18, paddingRight: 16 }}
            >
              <div style={{ fontSize: 22, fontWeight: 600, color: C.muted }}>{k}</div>
              <div
                style={{
                  fontFamily: 'Archivo',
                  fontWeight: 900,
                  fontSize: 48,
                  lineHeight: 1.05,
                  letterSpacing: '-0.02em',
                }}
              >
                {v}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
