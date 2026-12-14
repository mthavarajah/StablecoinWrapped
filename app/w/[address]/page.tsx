import type { Metadata } from 'next';
import { ErrorScreenPage } from '@/components/ErrorScreenPage';
import { WrapExperience } from '@/components/WrapExperience';
import { detectAddress } from '@/lib/address';
import { shortAddress } from '@/lib/format';
import { chainsFor } from '@/lib/request';
import { parseYear } from '@/lib/year';

type Props = {
  params: Promise<{ address: string }>;
  searchParams: Promise<{ year?: string | string[] }>;
};

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const address = decodeURIComponent((await params).address);
  const year = parseYear(first((await searchParams).year));
  const title = `${shortAddress(address)}'s ${year} in stablecoins · Stablecoin Wrapped`;
  return {
    title,
    openGraph: { title, description: 'Your year in stablecoins, wrapped.' },
    twitter: { card: 'summary_large_image', title },
  };
}

export default async function WrapPage({ params, searchParams }: Props) {
  const input = decodeURIComponent((await params).address).trim();
  const year = parseYear(first((await searchParams).year));
  const detected = detectAddress(input);
  if (!detected) return <ErrorScreenPage year={year} />;
  return <WrapExperience key={`${input}:${year}`} input={input} year={year} chains={chainsFor(detected)} />;
}
