'use client';
import { HBar } from '@/components/ui/Bar';
import { CountUp } from '@/components/ui/CountUp';
import { useGrow } from '@/components/ui/useGrow';
import { money } from '@/lib/format';
import s from '../Story.module.css';
import type { SlideProps } from './types';

export function TotalMoved({ r, on }: SlideProps) {
  const grown = useGrow(on);
  const { received, sent, moved } = r.totals;
  const max = Math.max(received, sent, 1);
  return (
    <>
      <div className={`${s.k} ${s.rise}`}>Total moved</div>
      <h2 className={`${s.rise} ${s.d1}`}>
        <CountUp to={moved} active={on} format={money} />
      </h2>
      <p className={`${s.sub} ${s.rise} ${s.d2}`}>{r.copy.total.sub}</p>
      <HBar
        className={`${s.rise} ${s.d3}`}
        label="Received"
        value={money(received)}
        pct={Math.round((received / max) * 100)}
        color="#0d0d10"
        grown={grown}
      />
      <HBar
        className={`${s.rise} ${s.d4}`}
        label="Sent"
        value={money(sent)}
        pct={Math.round((sent / max) * 100)}
        color="#2f3dff"
        grown={grown}
      />
    </>
  );
}
