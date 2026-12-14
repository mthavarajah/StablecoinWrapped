import { CounterpartyLink } from '@/components/ui/CounterpartyLink';
import { ExplorerLink } from '@/components/ui/ExplorerLink';
import { chainName } from '@/lib/chains';
import { dateInTz, shortDate, tokenAmount } from '@/lib/format';
import type { WrapResult } from '@/lib/types';
import s from '../Dashboard.module.css';
import { Tile } from './Tile';

export function LargestTile({ r }: { r: WrapResult }) {
  return (
    <Tile span={6} bg="#16162a" kicker="Largest transfers" title={`Your ${r.largest.length === 5 ? 'five' : r.largest.length} biggest moves`} testId="tile-largest">
      <table className={`${s.tbl} ${s.lt}`}>
        <tbody>
          {r.largest.map((t) => (
            <tr key={t.chain + t.hash + t.amount}>
              <td>{shortDate(dateInTz(t.timestamp, r.tz))}</td>
              <td>
                <b>{tokenAmount(t.amount, t.token)}</b>
                <br />
                <span>
                  <CounterpartyLink chain={t.chain} address={t.counterparty} label={t.counterpartyLabel} /> ·{' '}
                  {chainName(t.chain)}
                </span>
              </td>
              <td>
                <ExplorerLink chain={t.chain} hash={t.hash}>
                  View ↗
                </ExplorerLink>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Tile>
  );
}
