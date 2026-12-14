import sample from '@/fixtures/wrap-sample.json';
import type { ChainId, ProgressEvent, WrapResult } from './types';

export const fixtureResult = sample as WrapResult;

export function fixtureEnabled(): boolean {
  return process.env.WRAP_FIXTURE === '1';
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fake progress (~150 ms apart) then the sample result, keyed to the requested chains. */
export async function runFixture(chains: ChainId[], emit: (ev: ProgressEvent) => void, year: number): Promise<void> {
  for (const chain of chains) emit({ type: 'progress', chain, status: 'started' });
  for (const chain of chains) {
    await sleep(150);
    emit({ type: 'progress', chain, status: 'done', transfers: 0 });
  }
  emit({ type: 'result', data: { ...fixtureResult, year } });
}
