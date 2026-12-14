import { Heatmap } from '@/components/ui/Heatmap';
import { longDate, money } from '@/lib/format';
import type { WrapResult } from '@/lib/types';
import { Tile } from './Tile';

export function DaysTile({ r }: { r: WrapResult }) {
  return (
    <Tile
      span={12}
      bg="var(--sky)"
      fg="var(--ink)"
      kicker="Every day of your year"
      title={`${r.totals.activeDays} active ${r.totals.activeDays === 1 ? 'day' : 'days'} · biggest on ${longDate(r.biggestDay.date)} (${money(r.biggestDay.usd)})`}
      testId="tile-days"
    >
      <Heatmap days={r.days} style={{ marginTop: 0 }} />
    </Tile>
  );
}
