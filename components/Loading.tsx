import { shortAddress } from '@/lib/format';
import type { ChainId } from '@/lib/types';
import { ChainChips, type ChipState } from './ChainChips';
import s from './Screen.module.css';

export function Loading({
  who,
  chains,
  state,
}: {
  who: string;
  chains: ChainId[];
  state: Partial<Record<ChainId, ChipState>>;
}) {
  return (
    <section className={s.screen} aria-live="polite" data-testid="loading">
      <div className={s.inner}>
        <div className={s.who}>{shortAddress(who)}</div>
        <h1>Wrapping your year…</h1>
        <ChainChips chains={chains} state={state} />
      </div>
    </section>
  );
}
