import { addressUrl, txUrl } from '@/lib/explorers';
import type { ChainId } from '@/lib/types';
import s from './ui.module.css';

type Props = { chain: ChainId; children: React.ReactNode; className?: string } & (
  | { address: string; hash?: never }
  | { hash: string; address?: never }
);

export function ExplorerLink({ chain, address, hash, children, className }: Props) {
  const href = hash ? txUrl(chain, hash) : addressUrl(chain, address as string);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className ? `${s.link} ${className}` : s.link}
    >
      {children}
    </a>
  );
}
