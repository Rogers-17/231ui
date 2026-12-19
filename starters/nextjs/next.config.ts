import type { NextConfig } from 'next';

const config: NextConfig = {
  // 231UI ships plain ES modules and CSS: no transpilePackages needed.
  poweredByHeader: false,
};

export default config;
