# 1name1

Koa + TypeScript + typedi 기반 API 서버 (solar SERVER 템플릿)

## 🛠 Set-up

```shell
# 레포 루트에서
yarn install
# .env 는 yarn solar 가 만들어 둡니다. (다른 앱과 겹치지 않는 PORT 자동 할당)
```

## 🚀 Scripts

```shell
yarn workspace 1name1 start:dev   # ts-node-dev (watch)
yarn workspace 1name1 build       # tsc -> dist/
yarn workspace 1name1 start       # node dist/index.js
yarn workspace 1name1 test        # node:test + fetch 통합 테스트
yarn workspace 1name1 typecheck
yarn workspace 1name1 lint
```

## 📁 Structure (DDD-ish)

```
src/
├── app.ts            # Koa 앱 조립 (middleware, router)
├── index.ts          # 서버 실행 + graceful shutdown
├── config/           # .env -> 타입 있는 config
├── middlewares/      # txId(uuid), request-logger, error-handler(HttpError)
├── routes/           # HTTP 레이어 (요청 파싱 / 응답)
├── services/<domain>/
│   ├── application/  # 유스케이스 (Service)
│   ├── domain/       # 모델 + 비즈니스 규칙
│   └── infrastructure/ # 저장소 (지금은 in-memory)
└── libs/             # 공용 유틸 (password hash 등)
```

## 🐳 Docker

레포 루트에서 빌드합니다. (`turbo prune` 으로 이 앱과 의존 workspace 만 추려서 설치)

```shell
docker build -f apps/1name1/Dockerfile -t 1name1 .
docker run --rm -p 4000:4000 -e CORS_ORIGIN=https://example.com -e COMMIT_HASH=$(git rev-parse --short HEAD) 1name1
```

-   실행 이미지는 production 의존성 + `dist` 만 담고 `node` 유저로 실행합니다. `HEALTHCHECK` 는 `/ping`
-   `.env` 는 이미지에 들어가지 않습니다 (`Dockerfile.dockerignore`, BuildKit 필요 — Docker 23+ 기본). 설정은 `-e` / `--env-file` 로 넘기세요.
-   graceful shutdown 은 최대 30초를 기다리는데 `docker stop` 기본값은 10초입니다. 긴 요청이 있다면 `docker run --stop-timeout 35` (k8s 는 `terminationGracePeriodSeconds`) 로 맞추세요.

## 🔌 Endpoints

| Method | Path            | 설명                                             |
| ------ | --------------- | ------------------------------------------------ |
| GET    | `/ping`         | `pong`                                           |
| GET    | `/health`       | 상태 / uptime / version / commit (`COMMIT_HASH`) |
| GET    | `/examples`     | 목록                                             |
| GET    | `/examples/:id` | 단건 (없으면 404)                                |
| POST   | `/examples`     | `{ "title": "..." }`                             |

에러 응답은 (404/405/429 포함) 항상 `{ "error": { "status", "message", "txId" } }` 형태이며, 모든 응답에 `X-Request-Id` 헤더가 붙습니다.
