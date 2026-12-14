import { compact, MONTHS_SHORT } from '@/lib/format';
import s from './ui.module.css';

export function MonthBars({ months }: { months: { month: number; usd: number }[] }) {
  const max = Math.max(1, ...months.map((m) => m.usd));
  const hi = months.findIndex((m) => m.usd === max);
  return (
    <div className={s.months}>
      {months.map((m, i) => (
        <div key={m.month} className={i === hi ? s.hi : undefined}>
          <span>{compact(m.usd)}</span>
          <i style={{ height: `${Math.round((m.usd / max) * 150)}px` }} />
          <span>{MONTHS_SHORT[i]}</span>
        </div>
      ))}
    </div>
  );
}
