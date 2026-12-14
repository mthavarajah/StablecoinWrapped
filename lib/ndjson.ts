import type { ProgressEvent } from './types';

export const NDJSON_HEADERS = {
  'Content-Type': 'application/x-ndjson; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export function line(ev: ProgressEvent): string {
  return JSON.stringify(ev) + '\n';
}

/** Streams the events `run` emits as NDJSON. */
export function ndjsonStream(run: (emit: (ev: ProgressEvent) => void) => Promise<void>): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (ev: ProgressEvent) => controller.enqueue(enc.encode(line(ev)));
      try {
        await run(emit);
      } catch {
        emit({ type: 'error', code: 'upstream' });
      } finally {
        controller.close();
      }
    },
  });
}
