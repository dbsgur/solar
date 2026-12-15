/**
 * next CLI 래퍼: env 파일의 PORT 만 먼저 반영한 뒤 next 를 실행한다.
 * NOTE: next 는 포트를 정한 "뒤에" env 파일을 읽기 때문에, .env 의 PORT(yarn solar 가 할당)를 무시한다.
 *       PORT 외의 값은 건드리지 않는다. 전부 process.env 에 올리면 next 가 셸에서 온 값으로 취급해서
 *       .env.local / .env.production 보다 .env 가 우선되고, dev 서버의 env 리로드도 안 먹힌다.
 *       셸에 이미 PORT 가 있으면 그 값이 우선. (PORT=4000 yarn start)
 */
const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');

const root = path.join(__dirname, '..');
const command = process.argv[2];
const mode = command === 'dev' ? 'development' : 'production';

if (!process.env.PORT) {
  // next 와 같은 우선순위 (앞이 우선)
  const files = [`.env.${mode}.local`, '.env.local', `.env.${mode}`, '.env'];
  for (const file of files) {
    const full = path.join(root, file);
    if (!fs.existsSync(full)) continue;
    const { PORT } = parseEnv(fs.readFileSync(full, 'utf8'));
    if (PORT) {
      process.env.PORT = PORT;
      break;
    }
  }
}

require('next/dist/bin/next');
