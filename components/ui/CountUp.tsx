'use client';
import { useEffect, useRef, useState } from 'react';

/** Counts from 0 to `to` over 1.4 s (ease-out cubic) when `active`; instant under reduced motion. */
export function CountUp({ to, active, format }: { to: number; active: boolean; format: (v: number) => string }) {
  const [v, setV] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (!active) {
      const t = setTimeout(() => setV(0), 0);
      return () => clearTimeout(t);
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let start = 0;
    const step = (n: number) => {
      if (!start) start = n;
      const k = Math.min(1, (n - start) / 1400);
      setV(to * (1 - (1 - k) ** 3));
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    const t = setTimeout(() => {
      if (reduce) setV(to);
      else raf.current = requestAnimationFrame(step);
    }, 250);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf.current);
    };
  }, [active, to]);
  return <>{format(v)}</>;
}
