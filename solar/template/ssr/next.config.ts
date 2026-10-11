import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // NOTE: Docker 등에서 node_modules 없이 실행할 수 있는 최소 번들(.next/standalone)을 만든다.
  output: 'standalone',
  // NOTE: 모노레포 루트 기준으로 의존성을 추적해야 standalone 에 hoist 된 패키지가 포함된다.
  outputFileTracingRoot: path.join(__dirname, '../../'),
  turbopack: {
    root: path.join(__dirname, '../../'),
  },
};

export default nextConfig;
