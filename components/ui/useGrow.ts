'use client';
import { useEffect, useState } from 'react';

/** True 250 ms after `active` turns on, false as soon as it turns off (matches the reference's bar timing). */
export function useGrow(active: boolean, delay = 250): boolean {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    if (!active) {
      const t = setTimeout(() => setGrown(false), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setGrown(true), delay);
    return () => clearTimeout(t);
  }, [active, delay]);
  return grown;
}
