import { transferCount } from '@/lib/copy';
import { longDate, money } from '@/lib/format';
import type { WrapResult } from '@/lib/types';
import s from '../Dashboard.module.css';

export function KpiRow({ r }: { r: WrapResult }) {
  const daysInYear = r.days.length;
  const items: [string, string][] = [
    ['Received', money(r.totals.received)],
    ['Sent', money(r.totals.sent)],
    ['Transfers', transferCount(r.totals.transfers, r.capped)],
    ['Average transfer', money(r.totals.avgTransfer)],
    ['Active days', `${r.totals.activeDays} of ${daysInYear}`],
    ['Biggest day', longDate(r.biggestDay.date)],
  ];
  return (
    <div className={`${s.s12} ${s.kpis}`} data-testid="tile-kpis">
      {items.map(([k, v]) => (
        <div className={s.kpi} key={k}>
          <span>{k}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  );
}
