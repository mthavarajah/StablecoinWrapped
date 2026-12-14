import { RANK_BG, RANK_FG } from '@/lib/chains';
import s from './ui.module.css';

const SIZES = [180, 120, 96, 86, 70];
const POS: [number, number][] = [
  [8, 6],
  [52, 0],
  [58, 44],
  [14, 56],
  [40, 64],
];

export function Bubbles({ items, on }: { items: { label: string; share: number }[]; on: boolean }) {
  return (
    <div className={`${s.bub} ${on ? s.on : ''}`}>
      {items.slice(0, 5).map((c, i) => (
        <div
          key={c.label}
          style={{
            width: SIZES[i],
            height: SIZES[i],
            left: `${POS[i][0]}%`,
            top: `${POS[i][1]}%`,
            background: RANK_BG[i],
            color: RANK_FG[i],
            transitionDelay: `${0.2 + i * 0.12}s`,
          }}
        >
          <span>
            {c.label}
            <br />
            {c.share}%
          </span>
        </div>
      ))}
    </div>
  );
}
