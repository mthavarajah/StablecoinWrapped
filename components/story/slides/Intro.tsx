import s from '../Story.module.css';
import type { SlideProps } from './types';

export function Intro({ r }: SlideProps) {
  return (
    <>
      <div className={`${s.k} ${s.rise}`}>{r.year}, wrapped</div>
      <h2 className={`${s.rise} ${s.d1}`}>{r.copy.intro.title}</h2>
      <p className={`${s.sub} ${s.rise} ${s.d2}`}>{r.copy.intro.sub}</p>
    </>
  );
}
