import { z } from 'zod';
import { detectAddress, type DetectedAddress } from './address';
import { EVM_CHAINS } from './chains';
import type { ChainId } from './types';
import { defaultYear } from './year';

function validTz(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export const wrapQuery = z.object({
  address: z
    .string()
    .trim()
    .min(1)
    .max(255)
    .refine((v) => detectAddress(v) !== null, 'invalid_address'),
  year: z.coerce.number().int().min(2015).max(2100).catch(defaultYear()),
  tz: z.string().max(64).refine(validTz).catch('UTC'),
});

export type WrapQuery = z.infer<typeof wrapQuery>;

export function chainsFor(d: DetectedAddress): ChainId[] {
  if (d.kind === 'tron') return ['tron'];
  if (d.kind === 'solana') return ['solana'];
  return EVM_CHAINS;
}
