/**
 * next CLI 래퍼: .env 를 먼저 process.env 에 올린 뒤 next 를 실행한다.
 * NOTE: next 는 포트를 정한 "뒤에" .env 를 읽기 때문에, .env 의 PORT(yarn solar 가 할당)를 무시한다.
 *       이미 셸에 설정된 값은 덮어쓰지 않는다. (PORT=4000 yarn start 처럼 쓰면 그 값이 우선)
 */
const fs = require('node:fs');
const path = require('node:path');

const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

require('next/dist/bin/next');
