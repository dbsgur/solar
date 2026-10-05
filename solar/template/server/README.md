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

## 🔌 Endpoints

| Method | Path            | 설명                                             |
| ------ | --------------- | ------------------------------------------------ |
| GET    | `/ping`         | `pong`                                           |
| GET    | `/health`       | 상태 / uptime / version / commit (`COMMIT_HASH`) |
| GET    | `/examples`     | 목록                                             |
| GET    | `/examples/:id` | 단건 (없으면 404)                                |
| POST   | `/examples`     | `{ "title": "..." }`                             |

에러 응답은 (404/405/429 포함) 항상 `{ "error": { "status", "message", "txId" } }` 형태이며, 모든 응답에 `X-Request-Id` 헤더가 붙습니다.
