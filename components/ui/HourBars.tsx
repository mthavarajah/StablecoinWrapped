import s from './ui.module.css';

/** 24 hour bars, peak in lime. `story` grows from 0 when `grown`; `dash` is static. */
export function HourBars({
  hours,
  peak,
  variant,
  grown = true,
  className,
}: {
  hours: number[];
  peak: number;
  variant: 'story' | 'dash';
  grown?: boolean;
  className?: string;
}) {
  const max = Math.max(1, ...hours);
  const scale = variant === 'story' ? 94 : 130;
  return (
    <>
      <div className={`${s.hours} ${variant === 'dash' ? s.hoursDash : ''} ${className ?? ''}`}>
        {hours.map((v, h) => (
          <i
            key={h}
            style={{
              height: grown ? `${Math.round((v / max) * scale * 10) / 10}px` : 0,
              background: h === peak ? '#c6ff3a' : '#3a3a44',
            }}
          />
        ))}
      </div>
      <div className={s.axis}>
        {(variant === 'story'
          ? ['12 am', '12 pm', '11 pm']
          : ['12 am', '6 am', '12 pm', '6 pm', '11 pm']
        ).map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
    </>
  );
}
