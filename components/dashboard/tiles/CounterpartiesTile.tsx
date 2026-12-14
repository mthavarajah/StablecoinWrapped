import { CounterpartyLink } from '@/components/ui/CounterpartyLink';
import { money } from '@/lib/format';
import type { WrapResult } from '@/lib/types';
import s from '../Dashboard.module.css';
import { Tile } from './Tile';

export function CounterpartiesTile({ r }: { r: WrapResult }) {
  return (
    <Tile span={6} bg="var(--sun)" fg="var(--ink)" kicker="Top counterparties" title="Where your money went" testId="tile-counterparties">
      <table className={s.tbl}>
        <tbody>
          {r.counterparties.map((c, i) => (
            <tr key={c.chain + c.address}>
              <td>{i + 1}</td>
              <td>
                <CounterpartyLink chain={c.chain} address={c.address} label={c.label} />
              </td>
              <td>{money(c.usd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Tile>
  );
}
