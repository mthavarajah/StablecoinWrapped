import s from './ui.module.css';

const SHADES = ['rgba(13,13,16,.12)', 'rgba(13,13,16,.3)', 'rgba(13,13,16,.5)', 'rgba(13,13,16,.75)', '#0d0d10'];

/** 53 week-columns × 7 weekday-rows. Leading/trailing cells outside the year stay blank. */
export function Heatmap({
  days,
  className,
  style,
}: {
  days: { date: string; level: number }[];
  className?: string;
  style?: React.CSSProperties;
}) {
  const first = days[0]?.date;
  const lead = first ? new Date(first + 'T00:00:00Z').getUTCDay() : 0;
  const cells: (number | null)[] = [...Array<null>(lead).fill(null), ...days.map((d) => d.level)];
  while (cells.length < 53 * 7) cells.push(null);
  return (
    <div className={`${s.grid53} ${className ?? ''}`} style={style}>
      {cells.slice(0, 53 * 7).map((v, i) => (
        <i key={i} style={{ background: v === null ? 'transparent' : SHADES[v] }} />
      ))}
    </div>
  );
}
