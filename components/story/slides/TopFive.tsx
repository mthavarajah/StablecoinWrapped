import { CounterpartyLink } from '@/components/ui/CounterpartyLink';
import { money } from '@/lib/format';
import s from '../Story.module.css';
import type { SlideProps } from './types';

export function TopFive({ r }: SlideProps) {
  return (
    <>
      <div className={`${s.k} ${s.rise}`}>Where your money went</div>
      <h2 className={`${s.rise} ${s.d1}`}>{r.copy.top.title}</h2>
      <div className={`${s.rise} ${s.d2}`} style={{ marginTop: 14 }}>
        {r.counterparties.map((c, i) => (
          <div className={s.cp} key={c.chain + c.address}>
            <span className={s.n}>{i + 1}</span>
            <span>
              <CounterpartyLink chain={c.chain} address={c.address} label={c.label} />
            </span>
            <span className={s.v}>{money(c.usd)}</span>
          </div>
        ))}
      </div>
    </>
  );
}
