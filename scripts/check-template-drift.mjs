#!/usr/bin/env node
/**
 * solar/template/* 와 그 템플릿으로 만든 예제 앱(apps/diary-*)이 어긋나지 않았는지 검사한다.
 *
 * - 템플릿의 공용 파일(middleware, libs, 설정 등)은 앱과 byte 단위로 같아야 한다.
 *   (`1name1` placeholder 는 앱의 package.json name 으로 바꾼 뒤 비교한다)
 * - 앱마다 달라지는 파일(화면, 라우트, README 등)과 앱에만 있는 파일은 allowed 에 적는다.
 *   (템플릿에서 지운 공용 파일이 앱에 남아 있으면 잡기 위해, 앱 → 템플릿 방향도 검사한다)
 * - package.json 은 템플릿의 (dev)dependencies / scripts / engines 가 앱과 같아야 한다.
 *   (의도적으로 다른 script 는 allowedScripts 에 적는다)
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
      // 앱에만 있는 파일
      'src/app/components/BackgroundImage/',
      'src/app/components/Contact/',
    ],
    allowedScripts: [],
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
      // 앱에만 있는 파일
      'src/libs/openai/',
    ],
    // NOTE: 테스트가 실제 OpenAI 를 부르지 않도록 OPENAI_API_KEY 를 비운다.
    allowedScripts: ['test'],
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

for (const { template, app, allowed, allowedScripts } of PAIRS) {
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

  const templateFiles = new Set(listFiles(template));
  for (const file of listFiles(app)) {
    if (!templateFiles.has(file) && !isAllowed(file, allowed)) {
      problems.push(
        `${app}/${file}: not in ${template} (removed from the template, or add it to allowed)`,
      );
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
  const scripts = new Set([
    ...Object.keys(templatePkg.scripts ?? {}),
    ...Object.keys(appPkg.scripts ?? {}),
  ]);
  for (const name of scripts) {
    if (allowedScripts.includes(name)) continue;
    if (templatePkg.scripts?.[name] !== appPkg.scripts?.[name]) {
      problems.push(`${app}/package.json: scripts.${name} differs from the template`);
    }
  }
  if (JSON.stringify(templatePkg.engines) !== JSON.stringify(appPkg.engines)) {
    problems.push(`${app}/package.json: engines differs from the template`);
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
