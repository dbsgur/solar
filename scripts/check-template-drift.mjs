#!/usr/bin/env node
/**
 * solar/template/* 와 그 템플릿으로 만든 예제 앱(apps/diary-*)이 어긋나지 않았는지 검사한다.
 *
 * - 템플릿의 공용 파일(middleware, libs, 설정 등)은 앱과 byte 단위로 같아야 한다.
 *   (`1name1` placeholder 는 앱의 package.json name 으로 바꾼 뒤 비교한다)
 * - 앱마다 달라지는 파일(화면, 라우트, README 등)은 ALLOWED 에 적는다.
 * - package.json 은 템플릿의 (dev)dependencies 가 앱에 같은 버전으로 있어야 한다.
 *
 * 템플릿을 고쳤는데 이 검사가 실패하면: 같은 수정을 예제 앱에도 반영하거나,
 * 의도적으로 다른 파일이라면 ALLOWED 에 추가한다.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const PAIRS = [
  {
    template: 'solar/template/csr',
    app: 'apps/diary-client',
    allowed: [
      'README.md',
      'package.json',
      'src/index.html',
      'src/app/components/Layout/Layout.tsx',
      'src/app/components/index.ts',
      'src/app/hooks/index.ts',
      'src/app/models/index.ts',
      'src/app/repositories/index.ts',
      'src/app/routes/',
      'src/app/screens/',
    ],
  },
  {
    template: 'solar/template/server',
    app: 'apps/diary-server',
    allowed: [
      'README.md',
      'package.json',
      '.env.example',
      'src/config/index.ts',
      'src/libs/index.ts',
      'src/routes/',
      'src/services/',
      'test/',
    ],
  },
];

const isAllowed = (file, allowed) =>
  allowed.some((rule) => (rule.endsWith('/') ? file.startsWith(rule) : file === rule));

const listFiles = (dir) =>
  execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: path.join(ROOT, dir),
    encoding: 'utf-8',
  })
    .split('\n')
    .filter(Boolean)
    // NOTE: 삭제했지만 아직 커밋 안 된 파일은 제외
    .filter((file) => existsSync(path.join(ROOT, dir, file)));

const problems = [];

for (const { template, app, allowed } of PAIRS) {
  const appName = JSON.parse(readFileSync(path.join(ROOT, app, 'package.json'), 'utf-8')).name;
  // NOTE: 바이너리(favicon 등)가 utf-8 왕복으로 깨지지 않도록 placeholder 가 있을 때만 치환한다.
  const render = (buffer) =>
    buffer.includes('1name1')
      ? Buffer.from(buffer.toString('utf-8').replace(/1name1/g, appName))
      : buffer;
  for (const file of listFiles(template)) {
    if (isAllowed(file, allowed)) continue;
    const appFile = path.join(ROOT, app, file);
    if (!existsSync(appFile)) {
      problems.push(`${app}/${file}: missing (exists in ${template})`);
    } else if (
      !readFileSync(appFile).equals(render(readFileSync(path.join(ROOT, template, file))))
    ) {
      problems.push(`${app}/${file}: differs from ${template}/${file}`);
    }
  }

  const templatePkg = JSON.parse(readFileSync(path.join(ROOT, template, 'package.json'), 'utf-8'));
  const appPkg = JSON.parse(readFileSync(path.join(ROOT, app, 'package.json'), 'utf-8'));
  for (const field of ['dependencies', 'devDependencies']) {
    for (const [name, version] of Object.entries(templatePkg[field] ?? {})) {
      const actual = appPkg[field]?.[name];
      if (actual !== version) {
        problems.push(
          `${app}/package.json: ${field}.${name} is ${actual ?? 'missing'} (template: ${version})`,
        );
      }
    }
  }
}

if (problems.length > 0) {
  console.error(`✖ template drift (${problems.length})\n`);
  problems.forEach((p) => console.error(`  - ${p}`));
  console.error(
    '\n템플릿의 수정을 예제 앱에도 반영하거나, 의도된 차이면 scripts/check-template-drift.mjs 의 ALLOWED 에 추가하세요.',
  );
  process.exit(1);
}
console.log('✔ templates and example apps are in sync');
