import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  transpilePackages: ['@fulcrum/engine', '@fulcrum/brand'],
  poweredByHeader: false,
};

export default nextConfig;
