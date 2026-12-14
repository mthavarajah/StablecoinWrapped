import { LRow } from '@/components/ui/Bar';
import { chainName } from '@/lib/chains';
import { fee } from '@/lib/format';
import type { WrapResult } from '@/lib/types';
import { Tile } from './Tile';

export function FeesTile({ r }: { r: WrapResult }) {
  const max = Math.max(...r.fees.byChain.map((f) => f.usd), 0.0001);
  return (
    <Tile span={4} bg="var(--coral)" fg="var(--ink)" kicker="On-chain fees" title={`${fee(r.fees.total)} all year`} testId="tile-fees">
      {r.fees.byChain.map((f) => (
        <LRow
          key={f.chain}
          label={chainName(f.chain)}
          value={fee(f.usd)}
          pct={Math.max(2, Math.round((f.usd / max) * 100))}
          color="var(--ink)"
          valueWidth={64}
        />
      ))}
    </Tile>
  );
}
