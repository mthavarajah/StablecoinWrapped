'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ExplorerLink } from '@/components/ui/ExplorerLink';
import ui from '@/components/ui/ui.module.css';
import { chainName } from '@/lib/chains';
import { transferCount } from '@/lib/copy';
import { fee, money } from '@/lib/format';
import type { WrapResult } from '@/lib/types';
import s from './Dashboard.module.css';
import { ChainsTile } from './tiles/ChainsTile';
import { CoinsTile } from './tiles/CoinsTile';
import { CounterpartiesTile } from './tiles/CounterpartiesTile';
import { DaysTile } from './tiles/DaysTile';
import { FeesTile } from './tiles/FeesTile';
import { HeroTile } from './tiles/HeroTile';
import { HoursTile } from './tiles/HoursTile';
import { KpiRow } from './tiles/KpiRow';
import { LargestTile } from './tiles/LargestTile';
import { MonthsTile } from './tiles/MonthsTile';

export function wrapPath(r: WrapResult): string {
  return `/w/${r.ens ?? r.displayAddress}?year=${r.year}`;
}

export function summaryText(r: WrapResult, url: string): string {
  return (
    `My ${r.year} in stablecoins: moved ${money(r.totals.moved)} across ${transferCount(r.totals.transfers, r.capped)} transfers, ` +
    `paid ${fee(r.fees.total)} in fees, mostly ${r.coins[0]?.symbol} on ${chainName(r.primaryChain)}. ` +
    `Archetype: ${r.archetype.name}. ${url}`
  );
}

function useCopied(): [string | null, (key: string, text: string) => void] {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (key: string, text: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(key);
        setTimeout(() => setCopied((c) => (c === key ? null : c)), 2000);
      })
      .catch(() => setCopied(null));
  };
  return [copied, copy];
}

export function Dashboard({ r, onReplay, onNew }: { r: WrapResult; onReplay: () => void; onNew: () => void }) {
  const [copied, copy] = useCopied();
  const url = () => (process.env.NEXT_PUBLIC_SITE_URL || window.location.origin) + wrapPath(r);
  const ogHref = `/api/og?address=${encodeURIComponent(r.ens ?? r.address)}&year=${r.year}`;
  const dark = { bg: '#24242c', fg: 'var(--paper)' };
  return (
    <section className={s.dash} aria-label="Full dashboard of your stablecoin year" data-testid="dashboard">
      <div className={s.dhead}>
        <div>
          <h1>Your {r.year} in stablecoins</h1>
          <div className={s.addr}>
            <ExplorerLink chain={r.primaryChain} address={r.address}>
              {r.ens ?? r.displayAddress}
            </ExplorerLink>{' '}
            ·{' '}
            {r.chains.map((c, i) => (
              <span key={c}>
                {i > 0 && ', '}
                <ExplorerLink chain={c} address={r.address}>
                  {chainName(c)}
                </ExplorerLink>
              </span>
            ))}
          </div>
        </div>
        <div className={s.btns}>
          <Button bg="var(--paper)" fg="var(--ink)" onClick={onReplay}>
            Replay story
          </Button>
          <Button bg="var(--lime)" fg="var(--ink)" onClick={() => copy('summary', summaryText(r, url()))}>
            {copied === 'summary' ? 'Copied' : 'Copy summary'}
          </Button>
          <Button bg={dark.bg} fg={dark.fg} onClick={() => copy('link', url())}>
            {copied === 'link' ? 'Copied' : 'Copy link'}
          </Button>
          <a className={ui.btn} href={ogHref} download style={{ background: dark.bg, color: dark.fg }}>
            Download image
          </a>
          <Button bg={dark.bg} fg={dark.fg} onClick={onNew}>
            Wrap another wallet
          </Button>
        </div>
      </div>
      <div className={s.bento}>
        <HeroTile r={r} />
        <FeesTile r={r} />
        <KpiRow r={r} />
        <MonthsTile r={r} />
        <CoinsTile r={r} />
        <ChainsTile r={r} />
        <HoursTile r={r} />
        <DaysTile r={r} />
        <CounterpartiesTile r={r} />
        <LargestTile r={r} />
      </div>
    </section>
  );
}
