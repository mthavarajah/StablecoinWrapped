import { LRow } from '@/components/ui/Bar';
import { coinColor } from '@/lib/chains';
import type { WrapResult } from '@/lib/types';
import { Tile } from './Tile';

export function CoinsTile({ r }: { r: WrapResult }) {
  return (
    <Tile span={4} bg="var(--paper)" fg="var(--ink)" kicker="Stablecoins" title={r.copy.coin.tile} testId="tile-coins">
      {r.coins.map((c) => (
        <LRow key={c.symbol} label={c.symbol} value={`${c.share}%`} pct={c.share} color={coinColor(c.symbol)} />
      ))}
    </Tile>
  );
}
