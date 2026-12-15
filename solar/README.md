# solar (scaffolder)

`solar/template/*` 를 `apps/<name>` 으로 복사해서 새 앱을 만드는 CLI. 매번 새 프로젝트를 만들 때 환경 설정을 반복하지 않으려고 만들었다.

```shell
# 레포 루트에서
yarn solar                                   # 대화형
yarn solar --name my-web --type csr          # 비대화형
yarn solar -n my-api -t server -v 0.1.0
yarn solar --help
```

![yarn solar](../docs/images/cli.png)

## 동작

1. 인자 파싱 (`prompt/args.ts`). 모든 값이 있으면 프롬프트 없이 바로 생성
2. 없는 값만 질문 (`TextInput` – 한 readline 을 공유해서 파이프 입력도 안전 / `Selection` – raw mode, ↑↓ 또는 j/k, Enter)
3. `PackageBuilder`
   - `apps/<name>` 이 이미 있거나 예약어면 중단
   - `node_modules`, `dist`, `yarn.lock`, `.env` 등은 제외하고 복사
   - 텍스트 파일(`Dockerfile` 포함)의 `1name1` / `1version1` 치환
   - `.env.example` → `.env` 생성. `PORT` 는 다른 앱과 겹치지 않게 CSR 3000~ / SERVER 4000~ 에서 할당
     (앱마다 `.env` → `.env.example` → `package.json` 으로 판단한 코드 기본값 순. 값은 `dotenv.parse` 로 읽는다)
   - 실패 시 생성 중이던 폴더 삭제

## 템플릿

### CSR (`template/csr`)

- react, react-dom, react-router-dom 6
- @tanstack/react-query 5
- @mui/material 5 + @emotion
- axios
- webpack 5, webpack-dev-server, ts-loader, html-webpack-plugin, dotenv

### SERVER (`template/server`)

- koa, @koa/router, @koa/cors, koa-body, koa-ratelimit
- typedi + reflect-metadata
- dotenv, http-graceful-shutdown
- ts-node-dev (dev), tsc (build)

### SSR (`template/ssr`)

- Next.js 16 (App Router) + React 19 (`output: 'standalone'` 은 배포 방식에 따라 선택)
- 서버 컴포넌트에서 API 서버 호출 (`src/lib/api.ts`: `{ data }` 언랩, 타임아웃, 에러를 throw 하지 않고 값으로)
- `API_URL` 은 서버 전용 env (브라우저 번들에 안 들어감)
- ESLint 8 + `eslint-config-next@15` (다른 템플릿과 같은 lint-staged 로 동작), node:test
  - `eslint-config-next@16` 은 ESLint 9 (flat config) 전용이라 레포 전체가 ESLint 9 로 올라가기 전까지 15 를 쓴다

## 개발

```shell
yarn workspace solar typecheck
yarn workspace solar test    # node:test (args 파싱 / 검증, PackageBuilder)
```

템플릿을 고친 뒤에는 실제로 하나 만들어서 확인하는 게 제일 확실하다. (CI 의 `scaffold` job 이 같은 일을 한다)

```shell
yarn solar -n zz-check -t csr && yarn install
yarn workspace zz-check typecheck && yarn workspace zz-check lint && yarn workspace zz-check build
rm -rf apps/zz-check && yarn install
```
