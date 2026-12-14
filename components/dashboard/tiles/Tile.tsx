import s from '../Dashboard.module.css';

export function Tile({
  span,
  bg,
  fg,
  kicker,
  title,
  className,
  children,
  testId,
}: {
  span: 4 | 5 | 6 | 7 | 8 | 12;
  bg: string;
  fg?: string;
  kicker: string;
  title?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
  testId?: string;
}) {
  return (
    <div
      className={`${s.tile} ${s['s' + span]} ${className ?? ''}`}
      style={{ background: bg, color: fg }}
      data-testid={testId}
    >
      <div className={s.k}>{kicker}</div>
      {title !== undefined && <h3>{title}</h3>}
      {children}
    </div>
  );
}
