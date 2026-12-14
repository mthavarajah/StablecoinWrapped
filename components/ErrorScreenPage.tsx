'use client';
import { useRouter } from 'next/navigation';
import { ErrorScreen } from './ErrorScreen';

export function ErrorScreenPage({ year }: { year: number }) {
  const router = useRouter();
  return (
    <ErrorScreen code="invalid_address" year={year} onNew={() => router.push('/')} onRetry={() => router.refresh()} />
  );
}
