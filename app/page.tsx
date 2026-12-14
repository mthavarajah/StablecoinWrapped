import { AddressForm } from '@/components/AddressForm';
import { ChainChips } from '@/components/ChainChips';
import { CHAIN_ORDER } from '@/lib/chains';
import { defaultYear } from '@/lib/year';
import s from './page.module.css';

export default function Home() {
  const year = defaultYear();
  return (
    <section className={s.start}>
      <div>
        <h1>
          Your {year} in stablecoins. <span>Wrapped.</span>
        </h1>
        <p className={s.lead}>
          Paste any wallet. We read its USDC, USDT, PYUSD and DAI history across chains and turn a year of transfers
          into a story worth sharing.
        </p>
        <AddressForm />
        <ChainChips chains={CHAIN_ORDER} />
      </div>
      <div className={s.stack} aria-hidden="true">
        <div className={`${s.card} ${s.c1}`}>
          <small>Total moved</small>
          <div className={`big ${s.big}`}>$284,512</div>
        </div>
        <div className={`${s.card} ${s.c2}`}>
          <small>Your archetype</small>
          <div className={`big ${s.big}`}>The Bridge Hopper</div>
        </div>
        <div className={`${s.card} ${s.c3}`}>
          <small>Top stablecoin</small>
          <div className={`big ${s.big}`}>USDC, 68%</div>
        </div>
      </div>
    </section>
  );
}
