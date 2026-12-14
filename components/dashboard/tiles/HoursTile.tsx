import { HourBars } from '@/components/ui/HourBars';
import { hourLabel } from '@/lib/format';
import type { WrapResult } from '@/lib/types';
import { Tile } from './Tile';

export function HoursTile({ r }: { r: WrapResult }) {
  return (
    <Tile
      span={7}
      bg="#15151b"
      kicker="Time of day"
      title={`${r.copy.habits.short}: busiest at ${hourLabel(r.peakHour)}`}
      testId="tile-hours"
    >
      <HourBars hours={r.hours} peak={r.peakHour} variant="dash" />
    </Tile>
  );
}
