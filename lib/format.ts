const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const int = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const two = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** `$284,512` */
export function money(v: number): string {
  return '$' + int.format(Math.round(v));
}

/** "About" figures, rounded to two significant digits above $100: `$779.48` → `$780`. */
export function approxMoney(v: number): string {
  if (v < 100) return money(v);
  const mag = 10 ** (Math.floor(Math.log10(v)) - 1);
  return money(Math.round(v / mag) * mag);
}

/** Fees always show 2 decimals: `$41.20` */
export function fee(v: number): string {
  if (v > 0 && v < 0.005) return '<$0.01';
  return '$' + two.format(v);
}

/** Per-transaction fee in words: `19 cents` below a dollar, `$1.24` otherwise. */
export function feeEach(v: number): string {
  if (v < 0.005) return 'less than a cent';
  if (v < 0.995) {
    const c = Math.round(v * 100);
    return c === 1 ? '1 cent' : `${c} cents`;
  }
  return fee(v);
}

/** Month chart labels: `$40k`, `$1.2M`, `$800`. */
export function compact(v: number): string {
  if (v >= 1_000_000) return '$' + (Math.round(v / 100_000) / 10).toString() + 'M';
  if (v >= 1000) return '$' + Math.round(v / 1000) + 'k';
  return '$' + Math.round(v);
}

export function count(n: number): string {
  return int.format(n);
}

/** `38,400 USDC` */
export function tokenAmount(amount: number, token: string): string {
  return `${int.format(Math.round(amount))} ${token}`;
}

/** `2026-03-14` → `March 14` */
export function longDate(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${MONTHS_LONG[m - 1]} ${d}`;
}

/** Compact KPI date: `March 14` when it fits, else `Dec 14`. */
export function kpiDate(date: string): string {
  const long = longDate(date);
  if (long.length <= 8) return long;
  const [, m, d] = date.split('-').map(Number);
  return `${MONTHS_SHORT[m - 1]} ${d}`;
}

/** `2026-03-14` → `Mar 14` */
export function shortDate(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${MONTHS_SHORT[m - 1]} ${String(d).padStart(2, '0')}`;
}

/** Unix seconds → `YYYY-MM-DD` in an IANA timezone. */
export function dateInTz(ts: number, tz: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(ts * 1000));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Unix seconds → hour 0–23 in an IANA timezone. */
export function hourInTz(ts: number, tz: string): number {
  const h = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(
    new Date(ts * 1000),
  );
  return Number(h) % 24;
}

/** `23` → `11 pm` */
export function hourLabel(h: number): string {
  const suffix = h < 12 ? 'am' : 'pm';
  const n = h % 12 === 0 ? 12 : h % 12;
  return `${n} ${suffix}`;
}

/** `0x7a3f…d2e9` for EVM (first 6 + last 4), `TQn9…kXmP` for Tron/Solana (first 4 + last 4). */
export function shortAddress(a: string): string {
  if (a.endsWith('.eth')) return a;
  if (a.startsWith('0x')) return a.length > 12 ? `${a.slice(0, 6)}…${a.slice(-4)}` : a;
  return a.length > 10 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a;
}
