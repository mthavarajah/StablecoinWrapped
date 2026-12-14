'use client';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { ChainId, ProgressEvent, WrapResult } from '@/lib/types';
import type { ChipState } from './ChainChips';
import { Dashboard } from './dashboard/Dashboard';
import { ErrorScreen, type WrapError } from './ErrorScreen';
import { Loading } from './Loading';
import { Story } from './story/Story';

type Phase = { kind: 'loading' } | { kind: 'story' } | { kind: 'dash' } | { kind: 'error'; code: WrapError };

const MIN_LOADING_MS = 1200;

export function WrapExperience({ input, year, chains }: { input: string; year: number; chains: ChainId[] }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [chips, setChips] = useState<Partial<Record<ChainId, ChipState>>>({});
  const [result, setResult] = useState<WrapResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    const started = Date.now();
    const settle = (fn: () => void) => setTimeout(fn, Math.max(0, MIN_LOADING_MS - (Date.now() - started)));
    (async () => {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const qs = new URLSearchParams({ address: input, year: String(year), tz });
      let res: Response;
      try {
        res = await fetch(`/api/wrap?${qs}`, { signal: ctrl.signal });
      } catch {
        if (!ctrl.signal.aborted) settle(() => setPhase({ kind: 'error', code: 'upstream' }));
        return;
      }
      if (res.status === 429) return settle(() => setPhase({ kind: 'error', code: 'rate_limited' }));
      if (res.status === 400) return settle(() => setPhase({ kind: 'error', code: 'invalid_address' }));
      if (!res.ok || !res.body) return settle(() => setPhase({ kind: 'error', code: 'upstream' }));
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      let done = false;
      const handle = (ev: ProgressEvent) => {
        if (ev.type === 'progress') {
          if (ev.status === 'started') return;
          const chain = ev.chain;
          const st: ChipState = ev.status === 'done' ? 'done' : 'error';
          setChips((c) => ({ ...c, [chain]: st }));
        } else if (ev.type === 'result') {
          done = true;
          const data = ev.data;
          setChips(Object.fromEntries(data.chains.map((c) => [c, 'done'])));
          settle(() => {
            setResult(data);
            setPhase({ kind: 'story' });
          });
        } else if (ev.type === 'error') {
          done = true;
          settle(() => setPhase({ kind: 'error', code: ev.code }));
        }
      };
      try {
        for (;;) {
          const { value, done: end } = await reader.read();
          if (value) buf += dec.decode(value, { stream: true });
          let nl: number;
          while ((nl = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, nl).trim();
            buf = buf.slice(nl + 1);
            if (line) handle(JSON.parse(line) as ProgressEvent);
          }
          if (end) break;
        }
        if (buf.trim()) handle(JSON.parse(buf) as ProgressEvent);
      } catch {
        if (ctrl.signal.aborted) return;
      }
      if (!done && !ctrl.signal.aborted) settle(() => setPhase({ kind: 'error', code: 'upstream' }));
    })();
    return () => ctrl.abort();
  }, [input, year, attempt]);

  const toDash = useCallback(() => {
    setPhase({ kind: 'dash' });
    window.scrollTo(0, 0);
  }, []);
  const goNew = useCallback(() => router.push('/'), [router]);

  if (phase.kind === 'loading') return <Loading who={input} chains={chains} state={chips} />;
  if (phase.kind === 'error')
    return (
      <ErrorScreen
        code={phase.code}
        year={year}
        onNew={goNew}
        onRetry={() => {
          setChips({});
          setPhase({ kind: 'loading' });
          setAttempt((a) => a + 1);
        }}
      />
    );
  if (!result) return null;
  return (
    <>
      {phase.kind === 'story' && <Story r={result} onClose={toDash} />}
      {phase.kind === 'dash' && (
        <Dashboard r={result} onReplay={() => setPhase({ kind: 'story' })} onNew={goNew} />
      )}
    </>
  );
}
