import { shortAddress } from '@/lib/format';
import type { ChainId } from '@/lib/types';
import { ExplorerLink } from './ExplorerLink';

/** Labelled name or short address, always linked to the chain's explorer. */
export function CounterpartyLink({ chain, address, label }: { chain: ChainId; address: string; label?: string }) {
  return (
    <ExplorerLink chain={chain} address={address}>
      {label ?? shortAddress(address)}
    </ExplorerLink>
  );
}
