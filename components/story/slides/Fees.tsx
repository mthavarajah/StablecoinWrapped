'use client';
import { HBar } from '@/components/ui/Bar';
import { useGrow } from '@/components/ui/useGrow';
import { chainName } from '@/lib/chains';
import { fee } from '@/lib/format';
import s from '../Story.module.css';
import type { SlideProps } from './types';

const D = [s.d2, s.d3, s.d4, s.d4, s.d4, s.d4, s.d4];

export function Fees({ r, on }: SlideProps) {
  const grown = useGrow(on);
  const rows = r.fees.byChain;
  const max = Math.max(...rows.map((f) => f.usd), 0.0001);
  return (
    <>
      <div className={`${s.k} ${s.rise}`}>Fees</div>
      <h2 className={`${s.rise} ${s.d1}`}>{r.copy.fees.title}</h2>
      <p className={`${s.sub} ${s.rise} ${s.d2}`}>{r.copy.fees.sub}</p>
      {r.totals.sentTx > 0 &&
        rows.map((f, i) => (
          <HBar
            key={f.chain}
            className={`${s.rise} ${D[i]}`}
            label={chainName(f.chain)}
            value={fee(f.usd)}
            pct={Math.max(2, Math.round((f.usd / max) * 100))}
            color="#0d0d10"
            grown={grown}
          />
        ))}
    </>
  );
}
