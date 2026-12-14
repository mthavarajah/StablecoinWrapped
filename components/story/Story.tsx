'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { shortAddress } from '@/lib/format';
import type { WrapResult } from '@/lib/types';
import s from './Story.module.css';
import { Archetype } from './slides/Archetype';
import { BiggestDay } from './slides/BiggestDay';
import { Chains } from './slides/Chains';
import { Fees } from './slides/Fees';
import { Habits } from './slides/Habits';
import { Intro } from './slides/Intro';
import { ShareSlide } from './slides/ShareSlide';
import { TopCoin } from './slides/TopCoin';
import { TopFive } from './slides/TopFive';
import { TotalMoved } from './slides/TotalMoved';
import type { SlideProps } from './slides/types';

const DUR = 6500;

const SLIDES: { bg: string; fg: string; C: React.ComponentType<SlideProps> | null }[] = [
  { bg: '#2f3dff', fg: '#f4f1ea', C: Intro },
  { bg: '#c6ff3a', fg: '#0d0d10', C: TotalMoved },
  { bg: '#0d0d10', fg: '#f4f1ea', C: TopCoin },
  { bg: '#ff9ad5', fg: '#0d0d10', C: Chains },
  { bg: '#ff5a36', fg: '#0d0d10', C: Fees },
  { bg: '#7fd4ff', fg: '#0d0d10', C: BiggestDay },
  { bg: '#ffd23f', fg: '#0d0d10', C: TopFive },
  { bg: '#0d0d10', fg: '#f4f1ea', C: Habits },
  { bg: '#c6ff3a', fg: '#0d0d10', C: Archetype },
  { bg: '#2f3dff', fg: '#f4f1ea', C: null },
];
const LAST = SLIDES.length - 1;

export function Story({ r, onClose }: { r: WrapResult; onClose: () => void }) {
  const [cur, setCur] = useState(0);
  const [paused, setPaused] = useState(false);
  const fills = useRef<(HTMLElement | null)[]>([]);
  const nextRef = useRef<HTMLButtonElement>(null);
  const elapsed = useRef(0);

  const show = useCallback((i: number) => {
    elapsed.current = 0;
    setCur(Math.max(0, Math.min(LAST, i)));
  }, []);

  // progress + auto-advance
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    fills.current.forEach((f, j) => {
      if (f) f.style.width = j < cur ? '100%' : '0';
    });
    let t0 = performance.now();
    let raf = 0;
    const tick = (n: number) => {
      if (!paused && !reduce) elapsed.current += n - t0;
      t0 = n;
      const k = Math.min(1, elapsed.current / DUR);
      const f = fills.current[cur];
      if (f) f.style.width = (reduce ? 100 : k * 100) + '%';
      if (k >= 1 && cur < LAST) {
        show(cur + 1);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cur, paused, show]);

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') show(cur + 1);
      else if (e.key === 'ArrowLeft') show(cur - 1);
      else if (e.key === 'Escape') onClose();
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cur, show, onClose]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    nextRef.current?.focus();
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const fg = SLIDES[cur].fg;
  return (
    <section className={s.story} aria-label="Your stablecoin year, story view" data-testid="story">
      <div className={s.frame}>
        <div className={s.bars} style={{ color: fg }}>
          {SLIDES.map((_, i) => (
            <i key={i}>
              <b ref={(el) => void (fills.current[i] = el)} />
            </i>
          ))}
        </div>
        <div className={s.top} style={{ color: fg }}>
          <span className={s.who}>
            {r.ens ?? shortAddress(r.displayAddress)} · {r.year}
          </span>
          <button type="button" aria-label={paused ? 'Play' : 'Pause'} onClick={() => setPaused((p) => !p)}>
            {paused ? '▶' : '❚❚'}
          </button>
          <button type="button" aria-label="Skip to dashboard" title="Skip to dashboard" onClick={onClose}>
            ✕
          </button>
        </div>
        <div>
          {SLIDES.map(({ bg, fg: color, C }, i) => (
            <div
              key={i}
              className={`${s.slide} ${i === cur ? s.on : ''} ${i === LAST ? s.end : ''}`}
              style={{ background: bg, color }}
              data-slide={i}
              aria-hidden={i !== cur}
            >
              {C ? (
                <C r={r} on={i === cur} />
              ) : (
                <ShareSlide r={r} on={i === cur} onDash={onClose} onAgain={() => show(0)} />
              )}
            </div>
          ))}
        </div>
        <button type="button" className={`${s.tap} ${s.tapL}`} aria-label="Previous" onClick={() => show(cur - 1)} />
        <button
          type="button"
          ref={nextRef}
          className={`${s.tap} ${s.tapR}`}
          aria-label="Next"
          onClick={() => show(cur + 1)}
        />
      </div>
    </section>
  );
}
