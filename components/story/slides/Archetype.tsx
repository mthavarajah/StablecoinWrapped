import s from '../Story.module.css';
import type { SlideProps } from './types';

export function Archetype({ r }: SlideProps) {
  return (
    <>
      <div className={`${s.k} ${s.rise}`}>Your {r.year} archetype</div>
      <h2 className={`${s.rise} ${s.d1} ${s.xl}`}>{r.copy.archetype.title}</h2>
      <p className={`${s.sub} ${s.rise} ${s.d2}`}>{r.copy.archetype.sub}</p>
    </>
  );
}
