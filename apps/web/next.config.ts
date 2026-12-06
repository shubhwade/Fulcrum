import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@fulcrum/engine', '@fulcrum/brand'],
  poweredByHeader: false,
};

export default nextConfig;
