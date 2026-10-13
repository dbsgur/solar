import path from 'node:path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // NOTE: next dev 가 앱 폴더에 AGENTS.md 를 자동 생성하지 않게 한다.
  //       (업그레이드 안내용 AGENTS.md 는 끄면 매 실행마다 experimental 경고가 떠서 .gitignore 로 제외)
  agentRules: false,
  // NOTE: Docker 등에서 node_modules 없이 배포하려면 output: 'standalone' 을 켠다. (README 배포 참고)
  //       켜면 `next start` 는 지원되지 않으므로 .next/standalone/.../server.js 로 실행해야 한다.
  // NOTE: 모노레포 루트 기준으로 의존성을 추적해야 hoist 된 패키지를 찾는다. (standalone 포함)
  outputFileTracingRoot: path.join(__dirname, '../../'),
  turbopack: {
    root: path.join(__dirname, '../../'),
  },
};

export default nextConfig;
