import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { PackageBuilder } from '../prompt/PackageBuilder';

let root: string;
let templateRoot: string;
let appsRoot: string;

const write = async (file: string, content: string) => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content);
};
const exists = (file: string) =>
  fs.access(file).then(
    () => true,
    () => false,
  );

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), 'solar-test-'));
  templateRoot = path.join(root, 'template');
  appsRoot = path.join(root, 'apps');
  const csr = path.join(templateRoot, 'csr');
  await write(path.join(csr, 'package.json'), '{"name":"1name1","version":"1version1"}');
  await write(path.join(csr, 'README.md'), '# 1name1');
  await write(path.join(csr, 'src/index.html'), '<title>1name1</title>');
  await write(path.join(csr, 'src/logo.png'), '1name1-binary');
  await write(path.join(csr, '.env.example'), 'APP=1name1');
  await write(path.join(csr, 'Dockerfile'), 'RUN turbo prune 1name1');
  await write(path.join(csr, 'Dockerfile.dockerignore'), 'apps/1name1/dist');
  await write(path.join(csr, 'Dockerfile.prod'), 'CMD 1name1');
  // 템플릿에 남아있을 수 있는 로컬 흔적: 복사되면 안 된다.
  await write(path.join(csr, 'node_modules/x/index.js'), '');
  await write(path.join(csr, 'dist/main.js'), '');
  await write(path.join(csr, '.env'), 'SECRET=1');
  await write(path.join(csr, 'yarn.lock'), '');
  await fs.mkdir(appsRoot);
});

afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

const builder = () => new PackageBuilder({ templateRoot, appsRoot, silent: true });

describe('PackageBuilder', () => {
  it('copies the template and replaces placeholders in text files', async () => {
    const { path: dest } = await builder().create('csr', { name: 'my-app', version: '2.0.0' });
    assert.equal(dest, path.join(appsRoot, 'my-app'));
    const pkg = JSON.parse(await fs.readFile(path.join(dest, 'package.json'), 'utf-8'));
    assert.deepEqual(pkg, { name: 'my-app', version: '2.0.0' });
    assert.equal(await fs.readFile(path.join(dest, 'README.md'), 'utf-8'), '# my-app');
    assert.equal(
      await fs.readFile(path.join(dest, 'src/index.html'), 'utf-8'),
      '<title>my-app</title>',
    );
    assert.equal(await fs.readFile(path.join(dest, '.env.example'), 'utf-8'), 'APP=my-app');
    assert.equal(
      await fs.readFile(path.join(dest, 'Dockerfile'), 'utf-8'),
      'RUN turbo prune my-app',
    );
    assert.equal(
      await fs.readFile(path.join(dest, 'Dockerfile.dockerignore'), 'utf-8'),
      'apps/my-app/dist',
    );
    assert.equal(await fs.readFile(path.join(dest, 'Dockerfile.prod'), 'utf-8'), 'CMD my-app');
    // 바이너리(확장자 기준)는 건드리지 않는다.
    assert.equal(await fs.readFile(path.join(dest, 'src/logo.png'), 'utf-8'), '1name1-binary');
  });

  it('skips local artifacts and secrets', async () => {
    const { path: dest } = await builder().create('csr', { name: 'my-app', version: '1.0.0' });
    for (const ignored of ['node_modules', 'dist', 'yarn.lock']) {
      assert.equal(await exists(path.join(dest, ignored)), false, ignored);
    }
    // 템플릿의 .env 가 아니라 .env.example 로부터 새로 만든 .env 여야 한다.
    const env = await fs.readFile(path.join(dest, '.env'), 'utf-8');
    assert.doesNotMatch(env, /SECRET/);
    assert.match(env, /^APP=my-app$/m);
  });

  describe('.env / PORT', () => {
    beforeEach(async () => {
      await write(
        path.join(templateRoot, 'server/.env.example'),
        '# comment PORT=1\nNODE_ENV=development\nPORT=4000\nCORS_ORIGIN=x\n',
      );
      await write(path.join(templateRoot, 'server/package.json'), '{"name":"1name1"}');
    });

    it('uses the template default port when it is free', async () => {
      const created = await builder().create('server', { name: 'api', version: '1.0.0' });
      assert.equal(created.port, 4000);
      assert.equal(
        await fs.readFile(path.join(created.path, '.env'), 'utf-8'),
        '# comment PORT=1\nNODE_ENV=development\nPORT=4000\nCORS_ORIGIN=x\n',
      );
    });

    it('picks the next free port when other apps already use it', async () => {
      const first = await builder().create('server', { name: 'api-1', version: '1.0.0' });
      // .env 가 있으면 .env 의 값이 실제 포트다. (.env.example 은 무시)
      await write(path.join(appsRoot, 'other/.env'), 'PORT=4001\n');
      await write(path.join(appsRoot, 'other/.env.example'), 'PORT=4100\n');
      // .env 가 없으면 .env.example 을 본다.
      await write(path.join(appsRoot, 'legacy/.env.example'), 'PORT=4002\n');
      const second = await builder().create('server', { name: 'api-2', version: '1.0.0' });
      assert.equal(first.port, 4000);
      assert.equal(second.port, 4003);
      assert.match(await fs.readFile(path.join(second.path, '.env'), 'utf-8'), /^PORT=4003$/m);
    });

    it('reads PORT the same way dotenv does', async () => {
      const cases = [
        'PORT = 4000',
        'export PORT=4001',
        'PORT=4002 # dev',
        'PORT="4003"',
        'PORT=9999\nPORT=4004', // dotenv 는 마지막 값을 쓴다
      ];
      await Promise.all(
        cases.map((content, i) => write(path.join(appsRoot, `app-${i}/.env`), content)),
      );
      const created = await builder().create('server', { name: 'api', version: '1.0.0' });
      assert.equal(created.port, 4005);
    });

    it('falls back to .env.example, then to the code default, when .env has no PORT', async () => {
      // .env 는 있지만 PORT 가 없음 -> .env.example 의 4001
      await write(path.join(appsRoot, 'a/.env'), 'NODE_ENV=development\n');
      await write(path.join(appsRoot, 'a/.env.example'), 'PORT=4001\n');
      // PORT 를 어디에도 안 적은 서버 -> Koa 템플릿 기본값 4000, CSR -> 3000
      await write(path.join(appsRoot, 'b/package.json'), '{"dependencies":{"koa":"^2"}}');
      await write(path.join(appsRoot, 'c/.env'), 'API_HOST=x\n');
      await write(
        path.join(appsRoot, 'c/package.json'),
        '{"devDependencies":{"webpack-dev-server":"^5"}}',
      );
      // 포트를 알 수 없는 폴더 / 깨진 package.json 은 무시
      await write(path.join(appsRoot, 'd/package.json'), '{oops');
      await write(path.join(appsRoot, 'not-a-dir'), 'PORT=4002');

      const api = await builder().create('server', { name: 'api', version: '1.0.0' });
      const web = await builder().create('csr', { name: 'web', version: '1.0.0' });
      assert.equal(api.port, 4002);
      assert.equal(web.port, 3001);
    });

    it('includes symlinked apps', async () => {
      await write(path.join(root, 'outside/.env'), 'PORT=4000\n');
      await fs.symlink(path.join(root, 'outside'), path.join(appsRoot, 'linked'), 'dir');
      const created = await builder().create('server', { name: 'api', version: '1.0.0' });
      assert.equal(created.port, 4001);
    });

    it('appends PORT when .env.example has none', async () => {
      const created = await builder().create('csr', { name: 'web', version: '1.0.0' });
      assert.equal(created.port, 3000);
      assert.equal(
        await fs.readFile(path.join(created.path, '.env'), 'utf-8'),
        'APP=web\nPORT=3000\n',
      );
    });

    it('keeps CRLF line endings when filling secrets', async () => {
      await write(path.join(templateRoot, 'server/.env.example'), 'PORT=4000\r\nAUTH_SECRET=\r\n');
      const created = await builder().create('server', { name: 'api', version: '1.0.0' });
      const env = await fs.readFile(path.join(created.path, '.env'), 'utf-8');
      assert.match(env, /^AUTH_SECRET=[0-9a-f]{64}\r$/m);
    });

    it('fills an empty AUTH_SECRET= with a random value per app', async () => {
      await write(
        path.join(templateRoot, 'server/.env.example'),
        'PORT=4000\nAUTH_SECRET=\nAPI_SECRET=keep-me\nOAUTH_CLIENT_SECRET=\n',
      );
      const a = await builder().create('server', { name: 'api-a', version: '1.0.0' });
      const b = await builder().create('server', { name: 'api-b', version: '1.0.0' });
      const envA = await fs.readFile(path.join(a.path, '.env'), 'utf-8');
      const envB = await fs.readFile(path.join(b.path, '.env'), 'utf-8');
      const secretA = /^AUTH_SECRET=([0-9a-f]{64})$/m.exec(envA)?.[1];
      assert.ok(secretA, envA);
      assert.notEqual(secretA, /^AUTH_SECRET=(.*)$/m.exec(envB)?.[1]);
      assert.match(envA, /^API_SECRET=keep-me$/m);
      // 외부에서 발급받는 값은 채우지 않는다.
      assert.match(envA, /^OAUTH_CLIENT_SECRET=$/m);
      // .env.example 은 그대로 (git 에 올라가는 파일)
      assert.match(
        await fs.readFile(path.join(a.path, '.env.example'), 'utf-8'),
        /^AUTH_SECRET=$/m,
      );
    });

    it('does not create .env when the template has no .env.example', async () => {
      await fs.rm(path.join(templateRoot, 'server/.env.example'));
      const created = await builder().create('server', { name: 'api', version: '1.0.0' });
      assert.equal(created.port, undefined);
      assert.equal(await exists(path.join(created.path, '.env')), false);
    });
  });

  it('refuses to overwrite an existing app', async () => {
    await write(path.join(appsRoot, 'taken/keep.txt'), 'original');
    await assert.rejects(builder().create('csr', { name: 'taken', version: '1.0.0' }), /이미 존재/);
    assert.equal(await fs.readFile(path.join(appsRoot, 'taken/keep.txt'), 'utf-8'), 'original');
  });

  it('rejects reserved names', async () => {
    await assert.rejects(builder().create('csr', { name: 'solar', version: '1.0.0' }), /예약된/);
  });

  it('removes the half-created folder when something fails after copying', async () => {
    // NOTE: 깨진 심볼릭 링크는 복사는 되지만 placeholder 치환에서 읽다가 실패한다. (복사 "후" 실패)
    await fs.symlink(path.join(root, 'missing-target'), path.join(templateRoot, 'csr/broken.json'));
    await assert.rejects(builder().create('csr', { name: 'broken', version: '1.0.0' }), /ENOENT/);
    assert.equal(await exists(path.join(appsRoot, 'broken')), false);
  });

  it('rejects invalid names even when create() is called directly', async () => {
    await assert.rejects(
      builder().create('csr', { name: '../escaped', version: '1.0.0' }),
      /쓸 수 없습니다/,
    );
    assert.equal(await exists(path.join(appsRoot, '../escaped')), false);
    await assert.rejects(builder().create('csr', { name: 'con', version: '1.0.0' }), /예약된/);
  });

  it('build() creates SSR apps from template/ssr', async () => {
    await write(path.join(templateRoot, 'ssr/package.json'), '{"name":"1name1"}');
    await write(path.join(templateRoot, 'ssr/.env.example'), 'PORT=3000\nAPI_URL=x\n');
    // 다른 Next.js 앱이 PORT 없이 3000(next 기본값)을 쓰고 있다.
    await write(path.join(appsRoot, 'old-next/package.json'), '{"dependencies":{"next":"^16"}}');
    await builder().build({ name: 'next-app', version: '1.0.0', renderType: 'SSR' });
    const pkg = JSON.parse(
      await fs.readFile(path.join(appsRoot, 'next-app/package.json'), 'utf-8'),
    );
    assert.equal(pkg.name, 'next-app');
    assert.match(await fs.readFile(path.join(appsRoot, 'next-app/.env'), 'utf-8'), /^PORT=3001$/m);
  });
});
