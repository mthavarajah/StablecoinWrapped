import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { ImageResponse } from 'next/og';
import type { WrapResult } from '@/lib/types';
import { ShareCardImage } from './ShareCard';

export const OG_SIZE = { width: 1200, height: 630 };

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 600 | 900; style: 'normal' }[]> | null = null;
function loadFonts() {
  if (!fonts) {
    const dir = path.join(process.cwd(), 'assets/fonts');
    fonts = Promise.all([
      readFile(path.join(dir, 'archivo-latin-900-normal.woff')).then((data) => ({
        name: 'Archivo',
        data,
        weight: 900 as const,
        style: 'normal' as const,
      })),
      readFile(path.join(dir, 'inter-latin-600-normal.woff')).then((data) => ({
        name: 'Inter',
        data,
        weight: 600 as const,
        style: 'normal' as const,
      })),
      readFile(path.join(dir, 'inter-latin-400-normal.woff')).then((data) => ({
        name: 'Inter',
        data,
        weight: 400 as const,
        style: 'normal' as const,
      })),
    ]);
  }
  return fonts;
}

export async function shareImage(r: WrapResult | null, headers?: Record<string, string>): Promise<ImageResponse> {
  return new ImageResponse(<ShareCardImage r={r} />, { ...OG_SIZE, fonts: await loadFonts(), headers });
}
