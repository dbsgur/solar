# syntax=docker/dockerfile:1
#
# 레포 루트에서 빌드한다. (모노레포의 lockfile / workspace 가 필요)
#   docker build -f apps/diary-server/Dockerfile -t diary-server .
#   docker run --rm -p 4000:4000 -e CORS_ORIGIN=https://example.com diary-server
#
# turbo prune 으로 이 앱과 의존하는 workspace 만 남긴 뒤 설치/빌드하고,
# 실행 이미지에는 production 의존성과 dist 만 담는다.

ARG NODE_VERSION=20
ARG TURBO_VERSION=1.12.4

FROM node:${NODE_VERSION}-alpine AS base
RUN corepack enable
WORKDIR /repo

# 1) 이 앱에 필요한 workspace 만 out/ 으로 추린다.
FROM base AS pruner
ARG TURBO_VERSION
RUN npm install --global turbo@${TURBO_VERSION}
COPY . .
RUN turbo prune diary-server --docker

# 2) 의존성 설치(package.json 만 먼저 복사해 레이어 캐시) -> 빌드 -> production 의존성만 남기기
FROM base AS builder
COPY --from=pruner /repo/out/json/ .
RUN yarn install --immutable
COPY --from=pruner /repo/out/full/ .
# NOTE: turbo prune 은 workspace 가 아닌 루트 파일을 빼먹는다. tsconfig 의 extends 대상은 직접 복사한다.
COPY --from=pruner /repo/server-config.json ./
RUN yarn turbo run build --filter=diary-server \
    && yarn workspaces focus diary-server --production

# 3) 실행 이미지
FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /repo
ENV NODE_ENV=production \
    PORT=4000
COPY --from=builder --chown=node:node /repo .
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
    CMD wget -qO- "http://127.0.0.1:${PORT}/ping" || exit 1
CMD ["node", "apps/diary-server/dist/index.js"]
