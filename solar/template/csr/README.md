# 1name1

React 18 + TypeScript + Webpack 5 CSR 앱 (solar CSR 템플릿)

## 🛠 Set-up

```shell
# 레포 루트에서
yarn install
# .env 는 yarn solar 가 만들어 둡니다. (PORT 자동 할당, API_HOST 는 필요하면 수정)
```

## 🚀 Scripts

```shell
yarn workspace 1name1 start       # dev server (http://localhost:$PORT, 같은 네트워크에서도 접속 가능) + 브라우저 열기
yarn workspace 1name1 start:dev   # dev server (브라우저 X)
yarn workspace 1name1 build       # production build -> dist/
yarn workspace 1name1 typecheck
yarn workspace 1name1 lint
yarn workspace 1name1 test        # node:test (브라우저 없이 http-client / storage)
```

테스트는 `test/*.test.ts` 에 둡니다. 브라우저 API 는 `globalThis.window` 를 스텁하고, 네트워크는 axios `adapter` 옵션으로 대신합니다 (`test/http-client.test.ts` 참고). webpack `DefinePlugin` 상수는 `test/globals.ts` 에서 정의합니다.

## 📁 Structure

```
src/
├── index.tsx
├── app/
│   ├── App.tsx          # Providers (QueryClient, Theme, ErrorBoundary, Suspense)
│   ├── components/      # 공용 컴포넌트 (Layout, Loading, NotFound, ErrorBoundary ...)
│   ├── screens/         # 라우트 단위 화면
│   ├── routes/          # createBrowserRouter + 경로 상수
│   ├── hooks/           # react-query 훅 (queryKey 관리)
│   ├── repositories/    # API 호출 (httpClient 사용)
│   ├── models/          # 도메인 타입
│   └── libs/            # http-client, react-query, storage, auth(토큰), auth-router
└── assets/
```

경로 alias: `~components`, `~screens`, `~routes`, `~hooks`, `~repositories`, `~models`, `~libs/*`, `~assets/*`

## 🔐 Auth

SERVER 템플릿의 `/auth/signup`, `/auth/login`, `/auth/me` 와 연결되어 있습니다.

- `/login` 화면(로그인/회원가입), `/mypage` (로그인 필요 예시), 헤더의 로그인/로그아웃
- 토큰은 `localStorage` (`~libs/auth` 의 `authToken`). `src/index.tsx` 에서 `authToken.init()` 으로 복원
- 로그인이 필요한 화면은 `<AuthorizedRoute redirectTo={ROUTE_LOGIN} />` 아래에 두세요 (`src/app/routes/routes.tsx`)
- 토큰을 실은 요청이 401 이면 자동 로그아웃 → `/login` 으로 이동
- 서버 `.env` 의 `CORS_ORIGIN` 에 이 앱 주소를, 이 앱 `.env` 의 `API_HOST` 에 서버 주소를 넣어야 합니다

## ⚙️ Env

| 이름          | 기본값                  | 설명                                                                   |
| ------------- | ----------------------- | ---------------------------------------------------------------------- |
| `API_HOST`    | `http://localhost:4000` | API 서버 주소 (`__API_HOST__`로 주입). 빈 값이면 같은 origin 으로 요청 |
| `COMMIT_HASH` | `local`                 | `__COMMIT_HASH__` 상수 (헤더 전송은 기본 꺼짐 — CORS preflight 방지)   |
| `PORT`        | `3000`                  | dev server 포트                                                        |
