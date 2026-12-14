import { transferCount } from '@/lib/copy';
import { approxMoney, money } from '@/lib/format';
import type { WrapResult } from '@/lib/types';
import s from '../Dashboard.module.css';
import { Tile } from './Tile';

export function HeroTile({ r }: { r: WrapResult }) {
  const n = r.chains.length;
  return (
    <Tile span={8} bg="var(--cobalt)" kicker={`Total moved in ${r.year}`} className={s.hero} testId="tile-hero">
      <div className={`big ${s.big}`}>{money(r.totals.moved)}</div>
      <p>
        Across {transferCount(r.totals.transfers, r.capped)} transfers on {n} {n === 1 ? 'chain' : 'chains'}, about{' '}
        {approxMoney(r.totals.perDay)} a day. You received {money(r.totals.received)} and sent{' '}
        {money(r.totals.sent)}.
      </p>
      <span className={s.arch}>Archetype · {r.archetype.name}</span>
    </Tile>
  );
}
