# 1name1

React 18 + TypeScript + Webpack 5 CSR 앱 (solar CSR 템플릿)

## 🛠 Set-up

```shell
# 레포 루트에서
yarn install
cp apps/1name1/.env.example apps/1name1/.env   # API_HOST 설정 (선택)
```

## 🚀 Scripts

```shell
yarn workspace 1name1 start       # dev server (http://localhost:3000) + 브라우저 열기
yarn workspace 1name1 start:dev   # dev server (0.0.0.0, 브라우저 X)
yarn workspace 1name1 build       # production build -> dist/
yarn workspace 1name1 typecheck
yarn workspace 1name1 lint
```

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
│   └── libs/            # http-client, react-query, storage, auth-router
└── assets/
```

경로 alias: `~components`, `~screens`, `~routes`, `~hooks`, `~repositories`, `~models`, `~libs/*`, `~assets/*`

## ⚙️ Env

| 이름          | 기본값                  | 설명                                                                 |
| ------------- | ----------------------- | -------------------------------------------------------------------- |
| `API_HOST`    | `http://localhost:4000` | API 서버 주소 (`__API_HOST__`로 주입)                                |
| `COMMIT_HASH` | `local`                 | `__COMMIT_HASH__` 상수 (헤더 전송은 기본 꺼짐 — CORS preflight 방지) |
| `PORT`        | `3000`                  | dev server 포트                                                      |
