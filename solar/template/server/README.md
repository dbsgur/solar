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
docker run --rm -p 4000:4000 -e AUTH_SECRET=$(openssl rand -hex 32) -e CORS_ORIGIN=https://example.com -e COMMIT_HASH=$(git rev-parse --short HEAD) 1name1
```

-   실행 이미지는 production 의존성 + `dist` 만 담고 `node` 유저로 실행합니다. `HEALTHCHECK` 는 `/ping`
-   `.env` 는 이미지에 들어가지 않습니다 (`Dockerfile.dockerignore`, BuildKit 필요 — Docker 23+ 기본). 설정은 `-e` / `--env-file` 로 넘기세요.
-   graceful shutdown 은 최대 30초를 기다리는데 `docker stop` 기본값은 10초입니다. 긴 요청이 있다면 `docker run --stop-timeout 35` (k8s 는 `terminationGracePeriodSeconds`) 로 맞추세요.

## 🔐 Auth

-   이메일 + 비밀번호 가입/로그인, `Authorization: Bearer <token>` (HS256 JWT, 의존성 없는 구현 `src/libs/token`)
-   비밀번호는 scrypt(async) + salt 로 저장, 응답에는 절대 포함하지 않음
-   로그인 실패는 "이메일 없음 / 비밀번호 틀림" 을 구분하지 않고 같은 401 (가입 여부 노출 방지)
    -   단, 가입은 이미 있는 이메일에 409 를 주므로 가입 여부를 알 수 있다 (가입 rate limit 으로 대량 조회만 막음). 완전히 숨기려면 가입을 이메일 인증 방식으로 바꿀 것
-   가입/로그인은 각각 IP 당 분당 `AUTH_RATE_LIMIT_PER_MINUTE`(기본 10) 회로 제한. 프록시 뒤라면 `TRUST_PROXY` 를 꼭 맞추세요 (안 맞추면 모든 사용자가 프록시 IP 하나의 한도를 나눠 씀)
-   보호할 라우트에는 `requireAuth(config.authSecret)` 를 붙이고 `ctx.state.userId` 를 쓰면 됩니다 (`src/routes/auth` 의 `/me` 참고)
-   `AUTH_SECRET` 은 `NODE_ENV` 가 `development` / `test` 가 아니면 필수 (없거나 개발용 기본 키면 기동 실패). `yarn solar` 로 만들면 `.env` 에 랜덤 값이 들어갑니다
-   토큰은 stateless 라 로그아웃·비밀번호 변경으로 폐기되지 않습니다. 그래서 TTL 을 짧게(기본 1일, 최대 30일) 둡니다. 폐기가 필요하면 refresh token / 서버 세션으로 확장하세요
-   이메일은 254자, 비밀번호는 8~128자(NFKC 정규화 후)
-   유저 저장소는 메모리(`src/services/user/infrastructure`)라 재시작하면 사라집니다. DB 로 바꿀 땐 email 에 unique index

## 🔌 Endpoints

| Method | Path            | 설명                                             |
| ------ | --------------- | ------------------------------------------------ |
| GET    | `/ping`         | `pong`                                           |
| GET    | `/health`       | 상태 / uptime / version / commit (`COMMIT_HASH`) |
| POST   | `/auth/signup`  | `{ email, password }` → 201 `{ user, token }`    |
| POST   | `/auth/login`   | `{ email, password }` → `{ user, token }`        |
| GET    | `/auth/me`      | `Authorization: Bearer <token>` → `user`         |
| GET    | `/examples`     | 목록                                             |
| GET    | `/examples/:id` | 단건 (없으면 404)                                |
| POST   | `/examples`     | `{ "title": "..." }`                             |

에러 응답은 (404/405/429 포함) 항상 `{ "error": { "status", "message", "txId" } }` 형태이며, 모든 응답에 `X-Request-Id` 헤더가 붙습니다.
