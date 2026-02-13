import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@stateloom/core',
    '@stateloom/store',
    '@stateloom/react',
    '@stateloom/server',
    '@stateloom/persist',
    '@stateloom/persist-redis',
  ],
};

export default nextConfig;
