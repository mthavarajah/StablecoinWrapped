import { CounterpartyLink } from '@/components/ui/CounterpartyLink';
import { Heatmap } from '@/components/ui/Heatmap';
import s from '../Story.module.css';
import type { SlideProps } from './types';

export function BiggestDay({ r }: SlideProps) {
  const top = r.biggestDay.top;
  return (
    <>
      <div className={`${s.k} ${s.rise}`}>Your biggest day</div>
      <h2 className={`${s.rise} ${s.d1}`}>{r.copy.biggest.title}</h2>
      <p className={`${s.sub} ${s.rise} ${s.d2}`}>
        {r.copy.biggest.pre}
        <CounterpartyLink chain={top.chain} address={top.counterparty} label={top.counterpartyLabel} />
        {r.copy.biggest.post}
      </p>
      <Heatmap days={r.days} className={`${s.rise} ${s.d3}`} />
    </>
  );
}
