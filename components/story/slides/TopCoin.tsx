'use client';
import { HBar } from '@/components/ui/Bar';
import { useGrow } from '@/components/ui/useGrow';
import { coinColor } from '@/lib/chains';
import s from '../Story.module.css';
import type { SlideProps } from './types';

const D = [s.d2, s.d3, s.d4, s.d4, s.d4];

export function TopCoin({ r, on }: SlideProps) {
  const grown = useGrow(on);
  return (
    <>
      <div className={`${s.k} ${s.rise}`}>Your number one</div>
      <h2 className={`${s.rise} ${s.d1}`}>{r.copy.coin.title}</h2>
      <p className={`${s.sub} ${s.rise} ${s.d2}`}>{r.copy.coin.sub}</p>
      {r.coins.map((c, i) => (
        <HBar
          key={c.symbol}
          className={`${s.rise} ${D[i]}`}
          label={c.symbol}
          value={`${c.share}%`}
          pct={c.share}
          color={coinColor(c.symbol)}
          track="#1f1f26"
          grown={grown}
        />
      ))}
    </>
  );
}
