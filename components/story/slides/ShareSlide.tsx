import { shareStats } from '@/components/ShareCard';
import { shortAddress } from '@/lib/format';
import s from '../Story.module.css';
import type { SlideProps } from './types';

export function ShareSlide({ r, onDash, onAgain }: SlideProps & { onDash: () => void; onAgain: () => void }) {
  return (
    <>
      <div className={`${s.k} ${s.rise}`}>Share your year</div>
      <div className={`${s.share} ${s.rise} ${s.d1}`}>
        <div className={s.shareTitle}>My {r.year}, wrapped.</div>
        <div className={s.shareWho}>{r.ens ?? shortAddress(r.displayAddress)} · Stablecoin Wrapped</div>
        <div className={s.row}>
          {shareStats(r).map(([k, v]) => (
            <div key={k}>
              {k}
              <b>{v}</b>
            </div>
          ))}
        </div>
      </div>
      <div className={`${s.acts} ${s.rise} ${s.d2}`}>
        <button type="button" onClick={onDash} style={{ background: '#c6ff3a', color: '#0d0d10' }}>
          See full dashboard
        </button>
        <button type="button" onClick={onAgain} style={{ background: '#f4f1ea', color: '#0d0d10' }}>
          Watch again
        </button>
      </div>
    </>
  );
}
