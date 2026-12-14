'use client';
import s from './Screen.module.css';

export type WrapError = 'no_activity' | 'upstream' | 'rate_limited' | 'invalid_address';

export function ErrorScreen({
  code,
  year,
  onRetry,
  onNew,
}: {
  code: WrapError;
  year: number;
  onRetry: () => void;
  onNew: () => void;
}) {
  const view =
    code === 'no_activity'
      ? {
          title: 'Quiet year.',
          sub: `No stablecoin transfers found for this wallet in ${year}.`,
          cta: 'Try another wallet',
          go: onNew,
        }
      : code === 'rate_limited'
        ? { title: 'Too many wraps at once. Give it a minute.', cta: 'Try again', go: onRetry }
        : code === 'invalid_address'
          ? { title: "That doesn't look like a wallet address.", cta: 'Try another wallet', go: onNew }
          : { title: 'Couldn’t reach the blockchain right now.', cta: 'Try again', go: onRetry };
  return (
    <section className={s.screen} data-testid="error">
      <div className={s.inner}>
        <h1>{view.title}</h1>
        {'sub' in view && view.sub ? <p className={s.sub}>{view.sub}</p> : <div style={{ height: 26 }} />}
        <button type="button" className={s.btn} onClick={view.go}>
          {view.cta}
        </button>
      </div>
    </section>
  );
}
