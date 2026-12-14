import s from './ui.module.css';

/** Story bar: label row above a 34px track that grows to `pct`. */
export function HBar({
  label,
  value,
  pct,
  color,
  track,
  grown,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  pct: number;
  color: string;
  track?: string;
  grown: boolean;
  className?: string;
}) {
  return (
    <div className={`${s.hbar} ${className ?? ''}`}>
      <div className={s.lab}>
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className={s.tr} style={track ? { background: track } : undefined}>
        <div className={s.fl} style={{ background: color, width: grown ? `${pct}%` : 0 }} />
      </div>
    </div>
  );
}

/** Dashboard bar row: label · bar · value. */
export function LRow({
  label,
  value,
  pct,
  color,
  valueWidth,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  pct: number;
  color: string;
  valueWidth?: number;
}) {
  return (
    <div
      className={s.lrow}
      style={valueWidth ? { gridTemplateColumns: `90px minmax(0,1fr) ${valueWidth}px` } : undefined}
    >
      <span>{label}</span>
      <span className={s.tr}>
        <i style={{ width: `${pct}%`, background: color }} />
      </span>
      <span className={s.p}>{value}</span>
    </div>
  );
}
