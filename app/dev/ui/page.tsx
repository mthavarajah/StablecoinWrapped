'use client';
import { HBar, LRow } from '@/components/ui/Bar';
import { Bubbles } from '@/components/ui/Bubbles';
import { Button } from '@/components/ui/Button';
import { CountUp } from '@/components/ui/CountUp';
import { ExplorerLink } from '@/components/ui/ExplorerLink';
import { Heatmap } from '@/components/ui/Heatmap';
import { HourBars } from '@/components/ui/HourBars';
import { MonthBars } from '@/components/ui/MonthBars';
import { chainName, coinColor } from '@/lib/chains';
import { fixtureResult as r } from '@/lib/fixture';
import { money } from '@/lib/format';

const box = (bg: string, fg = '#0d0d10'): React.CSSProperties => ({
  background: bg,
  color: fg,
  borderRadius: 22,
  padding: 22,
  marginBottom: 14,
});

export default function DevUI() {
  return (
    <main style={{ maxWidth: 1240, margin: '0 auto', padding: 28 }}>
      <h1 style={{ fontSize: 56, lineHeight: 0.95, marginBottom: 20 }}>UI primitives</h1>
      <div style={box('#c6ff3a')}>
        <h2 style={{ fontSize: 60, lineHeight: 0.92 }}>
          <CountUp to={r.totals.moved} active format={money} />
        </h2>
        <HBar label="Received" value={money(r.totals.received)} pct={100} color="#0d0d10" grown />
        <HBar label="Sent" value={money(r.totals.sent)} pct={86} color="#2f3dff" grown />
      </div>
      <div style={box('#0d0d10', '#f4f1ea')}>
        {r.coins.map((c) => (
          <HBar key={c.symbol} label={c.symbol} value={`${c.share}%`} pct={c.share} color={coinColor(c.symbol)} track="#1f1f26" grown />
        ))}
      </div>
      <div style={{ ...box('#ff9ad5'), height: 420, display: 'flex', flexDirection: 'column', maxWidth: 440 }}>
        <Bubbles on items={r.chainSplit.map((c) => ({ label: chainName(c.chain), share: c.share }))} />
      </div>
      <div style={box('#f4f1ea')}>
        {r.coins.map((c) => (
          <LRow key={c.symbol} label={c.symbol} value={`${c.share}%`} pct={c.share} color={coinColor(c.symbol)} />
        ))}
      </div>
      <div style={box('#15151b', '#f4f1ea')}>
        <MonthBars months={r.months} />
      </div>
      <div style={box('#15151b', '#f4f1ea')}>
        <HourBars hours={r.hours} peak={r.peakHour} variant="dash" />
      </div>
      <div style={box('#7fd4ff')}>
        <Heatmap days={r.days} style={{ marginTop: 0 }} />
      </div>
      <div style={{ ...box('#ffd23f'), display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <ExplorerLink chain="ethereum" address={r.counterparties[0].address}>
          Nova Exchange
        </ExplorerLink>
        <ExplorerLink chain="base" hash={r.largest[1].hash}>
          View ↗
        </ExplorerLink>
        <Button bg="var(--paper)" fg="var(--ink)">Replay story</Button>
        <Button bg="var(--lime)" fg="var(--ink)">Copy summary</Button>
        <Button bg="#24242c" fg="var(--paper)">Wrap another wallet</Button>
      </div>
    </main>
  );
}
