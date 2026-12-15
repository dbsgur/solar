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
yarn workspace 1name1 build       # next build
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

env 파일 우선순위는 Next.js 규칙을 따릅니다: `.env.$(NODE_ENV).local` > `.env.local` > `.env.$(NODE_ENV)` > `.env`. 셸에서 준 값이 가장 우선입니다.
`API_URL` 과 에러 내용은 개발 모드에서만 화면에 표시됩니다. (production 에서는 내부 주소를 HTML 에 노출하지 않음)

브라우저 코드에서 필요한 값은 `NEXT_PUBLIC_` 접두사를 붙여야 하고, 빌드 시점에 번들에 들어갑니다. 비밀값은 넣지 마세요.

## 📦 배포

기본은 `yarn workspace 1name1 build && yarn workspace 1name1 start` (node_modules 필요).

Docker 등에서 node_modules 없이 배포하려면 `next.config.ts` 에 `output: 'standalone'` 을 켭니다. 이 경우 `next start` 대신:

```shell
yarn workspace 1name1 build
cp -R apps/1name1/.next/static apps/1name1/.next/standalone/apps/1name1/.next/static
cp -R apps/1name1/public apps/1name1/.next/standalone/apps/1name1/public  # public 이 있으면
PORT=3000 HOSTNAME=0.0.0.0 API_URL=http://api:4000 node apps/1name1/.next/standalone/apps/1name1/server.js
```

- standalone 서버는 `.env` 의 `PORT` 를 읽지 않으므로 `PORT` / `HOSTNAME` 을 직접 넘긴다.
- `next build` 가 `.env*` 를 standalone 폴더로 복사하므로, 이미지에 개발용 값이 들어가지 않게 배포 환경 변수로 덮어쓰거나 복사 후 지울 것.
