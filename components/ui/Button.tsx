import s from './ui.module.css';

export function Button({
  bg,
  fg,
  className,
  style,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { bg: string; fg: string }) {
  return (
    <button
      type="button"
      className={`${s.btn} ${className ?? ''}`}
      style={{ background: bg, color: fg, ...style }}
      {...rest}
    />
  );
}
