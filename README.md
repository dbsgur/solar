# ☀️ solar

내 프로젝트용 **모노레포 템플릿 + 앱 생성기(scaffolder)**.
`yarn solar` 한 번으로 React CSR 앱, Next.js SSR 앱, Koa API 서버를 `apps/<name>` 에 만들고, 바로 workspace 로 붙여서 개발을 시작한다.

<p align="center">
  <img src="docs/images/cli.png" alt="yarn solar 실행 화면" width="640" />
</p>

---

## ✨ What's inside

| 영역                  | 구성                                                                                           |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| Monorepo              | Yarn 4 (berry, `node-modules` linker) workspaces + Turborepo                                   |
| Scaffolder (`solar/`) | 대화형 / 비대화형 CLI → `solar/template/{csr,server,ssr}` 를 `apps/<name>` 로 복사             |
| CSR 템플릿            | React 18 · TypeScript · Webpack 5 · React Router 6 · TanStack Query 5 · MUI 5 (다크모드 자동)  |
| SERVER 템플릿         | Koa · TypeScript · typedi · DDD 레이어 (application / domain / infrastructure)                 |
| SSR 템플릿            | Next.js 16 (App Router) · React 19 · Server Components                                         |
| 공용 패키지           | `@solar/date` (dayjs 래퍼), `@solar/utils`                                                     |
| 품질                  | ESLint (airbnb + type-checked `no-floating-promises` 등) + Prettier · husky + lint-staged · CI |

## 🚀 Quick start

```shell
nvm use            # Node 24 (.nvmrc)
corepack enable    # yarn 4.1.0 (packageManager). Node 25+ 는 corepack 이 빠졌으므로 먼저 npm i -g corepack
yarn install

yarn solar         # 대화형으로 앱 생성
yarn install       # 새 workspace 연결
yarn workspace <name> start:dev
```

비대화형(CI 등)으로도 만들 수 있다.

```shell
yarn solar --name my-web --type csr
yarn solar --name my-api --type server --version 0.1.0
yarn solar --help
```

| 옵션            | 설명                                                            |
| --------------- | --------------------------------------------------------------- |
| `-n, --name`    | 앱 이름. `apps/<name>` 으로 생성 (소문자/숫자, 그 사이의 `-._`) |
| `-t, --type`    | `csr` \| `server` \| `ssr` (Next.js App Router)                 |
| `-v, --version` | `package.json` version (기본 `1.0.0`)                           |

- 이미 있는 폴더나 예약된 이름(`solar` 등)이면 덮어쓰지 않고 에러로 종료한다.
- 생성 중 실패하면 만들다 만 폴더를 지운다.
- `.env` 도 같이 만든다. `PORT` 는 `apps/*` 의 다른 앱(`.env` → `.env.example` → 코드 기본값 순으로 확인)과 겹치지 않게 자동 할당한다 (CSR / SSR 3000, 3001… 을 함께 사용 / SERVER 4000, 4001…). `apps` 밖의 프로세스는 확인하지 않는다.
- 프론트와 서버를 잇는 값(CSR `API_HOST`, SERVER `CORS_ORIGIN`)은 자동으로 맞추지 않으니 생성 후 `.env` 에서 직접 맞춘다.
- 템플릿 안의 `1name1` / `1version1` placeholder 가 모든 텍스트 파일에서 치환된다.

## 🖼 Screenshots

### CSR 템플릿 (`yarn solar --type csr` 직후)

API 서버(`--type server`)의 `/health` 를 TanStack Query 로 호출해서 연결 상태를 보여준다. 시스템 설정에 따라 라이트/다크 테마가 자동 전환된다.

| Light                                                 | Dark                                                |
| ----------------------------------------------------- | --------------------------------------------------- |
| ![CSR 템플릿 - light](docs/images/csr-home-light.png) | ![CSR 템플릿 - dark](docs/images/csr-home-dark.png) |

| 404 (RouteError → NotFound)                  |
| -------------------------------------------- |
| ![CSR 템플릿 - 404](docs/images/csr-404.png) |

SERVER 템플릿의 `/auth/*` 와 붙여서 가입 / 로그인 / 로그인 필요 화면(`AuthorizedRoute`)까지 바로 동작한다.

| 로그인 (실패 시 서버 에러 메시지)                 | 마이페이지 (`/auth/me`)                                |
| ------------------------------------------------- | ------------------------------------------------------ |
| ![CSR 템플릿 - 로그인](docs/images/csr-login.png) | ![CSR 템플릿 - 마이페이지](docs/images/csr-mypage.png) |

### SSR 템플릿 (`yarn solar --type ssr` 직후)

서버 컴포넌트가 API 서버의 `/health` 를 서버에서 호출해서 HTML 로 내려준다. (브라우저는 API 를 직접 호출하지 않음)

| Light                                                 | Dark                                                | 404                                          |
| ----------------------------------------------------- | --------------------------------------------------- | -------------------------------------------- |
| ![SSR 템플릿 - light](docs/images/ssr-home-light.png) | ![SSR 템플릿 - dark](docs/images/ssr-home-dark.png) | ![SSR 템플릿 - 404](docs/images/ssr-404.png) |

### 예제 앱: diary (`apps/diary-client` + `apps/diary-server`)

일기를 쓰면 OpenAI 로 시 / 랩 가사 / 그림으로 바꿔주는 앱. 템플릿으로 만든 앱이 실제로 어떻게 확장되는지 보여주는 예제다.

| Home                                      | 일기 쓰기                                   |
| ----------------------------------------- | ------------------------------------------- |
| ![diary home](docs/images/diary-home.png) | ![diary write](docs/images/diary-write.png) |

<details>
<summary>CLI 전체 출력 (인트로 로고 포함)</summary>

<img src="docs/images/cli-full.png" alt="yarn solar 전체 출력" width="560" />

</details>

## 📦 Structure

```
.
├── apps/
│   ├── diary-client/        # 예제 CSR 앱
│   └── diary-server/        # 예제 API 서버 (OpenAI)
├── packages/
│   ├── date/                # @solar/date
│   └── utils/               # @solar/utils
├── solar/                   # scaffolder CLI
│   ├── index.ts             # 진입점 (인자 파싱 → 프롬프트 → 생성)
│   ├── questions.ts         # 질문 정의 (이름 / 버전 / 타입)
│   ├── prompt/              # TextInput, Selection, ProgressBar, PackageBuilder, args
│   ├── template/
│   │   ├── csr/
│   │   ├── server/
│   │   └── ssr/
│   └── test/                # node:test 단위 테스트
├── client-config.json       # CSR 앱 공용 tsconfig
├── server-config.json       # 서버 / 패키지 공용 tsconfig
└── turbo.json
```

### CSR 템플릿

```
src/app/
├── App.tsx          # QueryClientProvider → ThemeProvider → ErrorBoundary → Suspense → Router
├── components/      # Layout, Loading, NotFound, RouteError, ErrorBoundary, ThemeProvider
├── screens/         # 라우트 단위 화면
├── routes/          # createBrowserRouter + 경로 상수
├── hooks/           # react-query 훅 (queryKey 관리)
├── repositories/    # API 호출 (httpClient)
├── models/          # 도메인 타입
└── libs/            # http-client(axios), react-query, storage, auth(토큰 저장소), auth-router
```

- import alias: `~components`, `~screens`, `~routes`, `~hooks`, `~repositories`, `~models`, `~libs/*`, `~assets/*`
- `API_HOST` 는 `.env` → webpack `DefinePlugin` 으로 `__API_HOST__` 에 주입 (기본 `http://localhost:4000`)
- 인증: 토큰은 `localStorage` 에 저장 (`~libs/auth` 의 `authToken`, `useAuthToken`) → 새로고침해도 유지, 다른 탭의 로그인/로그아웃도 반영
  - 토큰을 실은 요청이 `401` 이면 자동 로그아웃, `AuthorizedRoute redirectTo="/login"` 이 원래 가려던 곳(`state.from`)을 기억
  - `localStorage` 토큰은 XSS 에 노출되므로, 더 강한 보호가 필요하면 서버에서 httpOnly 쿠키로 바꿀 것

### SERVER 템플릿

```
src/
├── app.ts           # Koa 조립: txId → logger → error-handler → CORS → rate-limit → body → router
├── index.ts         # listen + graceful shutdown
├── config/          # dotenv → 타입 있는 config
├── middlewares/     # uuid(X-Request-Id), request-logger, error-handler(HttpError)
├── routes/          # HTTP 레이어
├── services/<domain>/{application,domain,infrastructure}
└── libs/            # password(scrypt), ...
```

- 응답은 `{ data }`, 에러는 항상 `{ error: { status, message, txId } }` (매칭되는 라우트가 없을 때도 JSON 404)
- 404 / 405 / 429 까지 모두 JSON 에러. 외부 SDK 에러의 status 는 믿지 않고 `502` 로 바꿔서 내부 정보 노출을 막음
- `NODE_ENV=production` 에서는 5xx 메시지 숨김, `CORS_ORIGIN` 미설정 시 cross-origin 차단
- `X-Forwarded-For` 는 `TRUST_PROXY=<프록시 개수>` 를 설정했을 때만 신뢰 (rate limit 우회 방지)
- `/health`, `/ping` 은 rate limit 제외 (LB / probe 용), 깨진 JSON body 는 `400`
- `/health` 는 `version`(package.json) / `commit`(`COMMIT_HASH`) 도 내려줘서 배포된 버전을 바로 확인할 수 있다
- 환경 변수는 시작 시 검증한다. `PORT=abc`, `TRUST_PROXY=true` 처럼 형식이 틀리면 조용히 기본값으로 바꾸지 않고 에러로 종료 (`src/config/env.ts`)
- multipart(파일 업로드)는 전역으로 꺼져 있고, 필요한 라우트에만 켜도록 되어 있음
- `Dockerfile` 포함: `docker build -f apps/<name>/Dockerfile -t <name> .` (레포 루트에서). `turbo prune` → 설치/빌드 → production 의존성 + `dist` 만 담은 non-root 이미지

### SSR 템플릿 (Next.js App Router)

```
src/
├── app/
│   ├── layout.tsx       # 공통 레이아웃 + metadata
│   ├── page.tsx         # 서버 컴포넌트: API /health 를 서버에서 호출해서 렌더링
│   ├── not-found.tsx    # 404
│   ├── error.tsx        # 렌더링 에러 경계 (client component)
│   └── api/ping/        # Route Handler 예시
└── lib/api.ts           # 서버 전용 fetch (timeout, no-store, { ok, data } | { ok: false, error })
scripts/next.cjs         # env 파일의 PORT 만 먼저 반영하고 next 실행 (나머지는 Next.js 가 읽음)
```

- `API_URL` 은 서버에서만 읽으므로 브라우저 번들에 들어가지 않는다. 브라우저에서 필요한 값은 `NEXT_PUBLIC_` 접두사로 따로 만들 것
- API 서버가 꺼져 있어도 페이지는 `offline` 으로 렌더링된다 (에러로 죽지 않음)
- `API_URL`, API 에러 내용은 개발 모드에서만 화면에 표시 (production HTML 에 내부 주소 노출 안 함)
- `output: 'standalone'` 을 켜면 node_modules 없이 배포 가능 (앱 README 의 배포 참고)
- 다른 앱과 달리 Next.js 가 번들링하므로 `client-config.json` 을 쓰지 않는다

## 🧰 Root scripts

| 명령               | 설명                                           |
| ------------------ | ---------------------------------------------- |
| `yarn solar`       | 앱 생성기                                      |
| `yarn dev`         | 모든 앱 `start:dev` (turbo)                    |
| `yarn build`       | 전체 빌드 (패키지 → 앱 순서)                   |
| `yarn typecheck`   | 전체 `tsc --noEmit`                            |
| `yarn lint`        | 전체 ESLint (패키지 / CLI 는 Prettier check)   |
| `yarn test`        | 전체 테스트 (`node:test`, 아래 표 참고)        |
| `yarn check:drift` | 템플릿 ↔ 예제 앱(diary) 공용 파일 동기화 검사 |
| `yarn format`      | Prettier                                       |

### 🧪 Tests

추가 의존성 없이 `node:test` + `ts-node` 로 돌린다.

| 대상                 | 내용                                                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `solar`              | 인자 파싱 / 이름 검증, `PackageBuilder` (temp 폴더에 생성 → placeholder 치환, 무시 파일, 덮어쓰기 방지, 복사 후 실패 시 롤백, `.env` PORT 할당)                    |
| SERVER 템플릿        | `createApp().listen(0)` + `fetch` 통합 테스트 (health, JSON 404/405/413/429/501, 깨진 JSON 400, request-id, example CRUD, production 에러 메시지 숨김 / CORS 차단) |
| SERVER 템플릿 config | 환경 변수 검증 (`TRUST_PROXY=true`, `PORT=abc` 등은 시작 시 에러, `NODE_ENV` 없거나 모르는 값이면 production 취급)                                                 |
| SERVER 템플릿 auth   | 가입 / 로그인 / `me`, 토큰 위조·만료, 미가입·비밀번호 틀림 동일 401, 로그인 rate limit, `AUTH_SECRET` 필수(production)                                             |
| CSR 템플릿           | `httpClient` (`{ data }` 언랩, 서버 에러 메시지 → `Error.message`, Authorization), `storage` (차단된 환경에서도 안전)                                              |
| CSR 템플릿 auth      | 토큰 저장소 (탭 간 동기화, 저장소 차단 시 메모리), 401 자동 로그아웃 (오래된 요청 무시), API origin 외에는 토큰 안 보냄, 토큰이 바뀌면 이전 유저 캐시 삭제         |
| SSR 템플릿           | `apiGet` (성공 / HTTP 에러 / 네트워크 에러 / timeout / 응답 모양 오류를 throw 없이 결과로 반환, `API_URL` 끝 `/` 처리)                                             |
| `diary-server`       | 입력 검증, OpenAI 키 없을 때 503, SDK 에러 → 502/504/422 변환, 이미지 일부 실패 (실제 OpenAI 호출 없음)                                                            |
| `@solar/date`        | 호스트 TZ 4종 × 대상 TZ 6종 × 2024년 전체 날짜로 `startOfDay` / `endOfDay` DST 검증, 자정에 DST 가 바뀌는 지역(Santiago, Havana, Amman 등), 입력 검증 + 달력 연산  |
| `@solar/utils`       | `stripUndefined`, `conversionRate`, `isEqual` (sparse 배열, `-0`, null prototype), `strippedUnchanged`                                                             |

커밋 시 husky 가 `lint-staged` 를 실행한다 (`apps/**` 는 ESLint `--fix`, 나머지는 Prettier).

## ✅ CI

`.github/workflows/ci.yml`

1. **check**: `yarn install --immutable` → `check:drift` → `typecheck` → `lint` → `test` → `build` (yarn / turbo 캐시)
2. **scaffold**: `csr`, `server`, `ssr` 템플릿으로 실제 앱을 생성해서 `typecheck` / `lint` / `test` / `build` 후, 서버를 띄워 `/health` smoke test, SSR 페이지가 API 상태를 서버에서 렌더링하는지 확인, 서버 Docker 이미지를 빌드·실행해서 `/health` 확인

## 📝 TODO

- Nested monorepo
  - 지금은 프론트엔드 / 백엔드를 한 모노레포에 두고 있는데, 응집도가 떨어지는 구조일 수 있다.
  - `Root(공용 패키지, 스크립트) ─┬─ Client monorepo └─ Server monorepo` 형태가 맞지 않나 싶지만, 아직 프로젝트가 많지 않아서 현재 구조를 유지한다.
  - 프로젝트가 많아져 관리가 복잡해지면 그때 나눈다.
