import { LRow } from '@/components/ui/Bar';
import { chainName, RANK_BG } from '@/lib/chains';
import type { WrapResult } from '@/lib/types';
import { Tile } from './Tile';

export function ChainsTile({ r }: { r: WrapResult }) {
  return (
    <Tile span={5} bg="var(--pink)" fg="var(--ink)" kicker="Chains" title={r.copy.chains.tile} testId="tile-chains">
      {r.chainSplit.map((c, i) => (
        <LRow key={c.chain} label={chainName(c.chain)} value={`${c.share}%`} pct={c.share} color={RANK_BG[i] ?? '#3a3a44'} />
      ))}
    </Tile>
  );
}
