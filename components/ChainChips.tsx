import { chainName } from '@/lib/chains';
import type { ChainId } from '@/lib/types';
import s from './Field.module.css';

export type ChipState = 'idle' | 'done' | 'error';

export function ChainChips({ chains, state }: { chains: ChainId[]; state?: Partial<Record<ChainId, ChipState>> }) {
  return (
    <div className={s.chains}>
      {chains.map((c) => (
        <b key={c} className={state?.[c] === 'done' ? s.done : state?.[c] === 'error' ? s.error : undefined} data-chain={c} data-state={state?.[c] ?? 'idle'}>
          {chainName(c)}
        </b>
      ))}
    </div>
  );
}
