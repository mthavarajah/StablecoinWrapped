'use client';
import { HourBars } from '@/components/ui/HourBars';
import { useGrow } from '@/components/ui/useGrow';
import s from '../Story.module.css';
import type { SlideProps } from './types';

export function Habits({ r, on }: SlideProps) {
  const grown = useGrow(on);
  return (
    <>
      <div className={`${s.k} ${s.rise}`}>Habits</div>
      <h2 className={`${s.rise} ${s.d1}`}>{r.copy.habits.title}</h2>
      <p className={`${s.sub} ${s.rise} ${s.d2}`}>{r.copy.habits.sub}</p>
      <HourBars hours={r.hours} peak={r.peakHour} variant="story" grown={grown} className={`${s.rise} ${s.d3}`} />
    </>
  );
}
