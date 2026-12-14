import { MonthBars } from '@/components/ui/MonthBars';
import { MONTHS_SHORT } from '@/lib/format';
import type { WrapResult } from '@/lib/types';
import { Tile } from './Tile';

export function MonthsTile({ r }: { r: WrapResult }) {
  const max = Math.max(...r.months.map((m) => m.usd));
  const hi = r.months.findIndex((m) => m.usd === max);
  return (
    <Tile span={8} bg="#15151b" kicker="Volume by month" title={`${MONTHS_SHORT[hi]} was your biggest month`} testId="tile-months">
      <MonthBars months={r.months} />
    </Tile>
  );
}
