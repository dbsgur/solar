/**
 * webpack DefinePlugin 이 빌드 시점에 넣어주는 상수를 테스트(node)에서 대신 정의한다.
 * NOTE: test 스크립트의 `--require ./test/globals.ts` 로 모든 테스트 파일보다 먼저 로드된다.
 *       (`~libs/*` 같은 경로 alias 는 `--require tsconfig-paths/register` 가 처리한다)
 */
Object.assign(globalThis, {
  __API_HOST__: 'http://api.test',
  __COMMIT_HASH__: 'test',
});
