import { Bubbles } from '@/components/ui/Bubbles';
import { chainName } from '@/lib/chains';
import s from '../Story.module.css';
import type { SlideProps } from './types';

export function Chains({ r, on }: SlideProps) {
  return (
    <>
      <div className={`${s.k} ${s.rise}`}>Chain personality</div>
      <h2 className={`${s.rise} ${s.d1}`}>{r.copy.chains.title}</h2>
      <p className={`${s.sub} ${s.rise} ${s.d2}`}>{r.copy.chains.sub}</p>
      <Bubbles on={on} items={r.chainSplit.map((c) => ({ label: chainName(c.chain), share: c.share }))} />
    </>
  );
}
