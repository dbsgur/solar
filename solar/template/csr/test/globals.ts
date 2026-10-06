/**
 * webpack DefinePlugin 이 빌드 시점에 넣어주는 상수를 테스트(node)에서 대신 정의한다.
 * NOTE: 이 파일은 테스트 대상 모듈보다 먼저 import 해야 한다.
 */
Object.assign(globalThis, {
  __API_HOST__: 'http://api.test',
  __COMMIT_HASH__: 'test',
});
