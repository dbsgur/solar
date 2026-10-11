# 1name1

Next.js (App Router) + React 19 + TypeScript SSR 앱 (solar SSR 템플릿)

## 🛠 Set-up

```shell
# 레포 루트에서
yarn install
# .env 는 yarn solar 가 만들어 둡니다. (PORT 자동 할당, API_URL 은 필요하면 수정)
```

## 🚀 Scripts

```shell
yarn workspace 1name1 start:dev   # next dev (http://localhost:$PORT)
yarn workspace 1name1 build       # next build (output: standalone)
yarn workspace 1name1 start       # next start
yarn workspace 1name1 typecheck
yarn workspace 1name1 lint
yarn workspace 1name1 test        # node:test (src/lib)
```

## 📁 Structure

```
src/
├── app/
│   ├── layout.tsx       # 공통 레이아웃 (header)
│   ├── page.tsx         # 서버 컴포넌트: API /health 를 서버에서 호출
│   ├── error.tsx        # 렌더링 에러 화면
│   ├── not-found.tsx    # 404
│   └── api/ping/        # Route Handler 예시
└── lib/
    └── api.ts           # API 서버 호출 헬퍼 ({ data } 언랩, 타임아웃, 에러를 값으로)
```

경로 alias: `@/*` → `src/*`

## ⚙️ Env

| 이름      | 기본값                  | 설명                                                     |
| --------- | ----------------------- | -------------------------------------------------------- |
| `API_URL` | `http://localhost:4000` | 서버에서만 쓰는 API 주소 (브라우저 번들에 포함되지 않음) |
| `PORT`    | `3000`                  | `next dev` / `next start` 포트                           |

브라우저 코드에서 필요한 값은 `NEXT_PUBLIC_` 접두사를 붙여야 하고, 빌드 시점에 번들에 들어갑니다. 비밀값은 넣지 마세요.

## 📦 배포

`next.config.ts` 의 `output: 'standalone'` 으로 `.next/standalone` 에 node_modules 없이 실행 가능한 서버가 만들어집니다.

```shell
yarn workspace 1name1 build
node apps/1name1/.next/standalone/apps/1name1/server.js
```

`.next/static`, `public` 은 standalone 에 자동으로 복사되지 않으니 같이 복사하거나 CDN 에 올리세요.
