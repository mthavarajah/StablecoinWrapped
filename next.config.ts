import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  outputFileTracingIncludes: {
    '/api/og': ['./assets/fonts/**'],
    '/w/[address]/opengraph-image': ['./assets/fonts/**'],
  },
};

export default nextConfig;
