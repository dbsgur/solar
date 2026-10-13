import { randomBytes } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import colors from 'colors/safe';
import dotenv from 'dotenv';
import fsExtra from 'fs-extra';
import { Answers } from '../types/Prompt';
import { ProgressBar } from './ProgressBar';

type TemplateName = 'csr' | 'server' | 'ssr';

export interface CreatedApp {
  /** 생성된 앱 폴더 */
  path: string;
  /** .env 에 할당한 PORT (템플릿에 .env.example 이 없으면 undefined) */
  port?: number;
}

// NOTE: 템플릿별 기본 포트. 이미 다른 앱이 쓰고 있으면 1씩 올린다.
const DEFAULT_PORTS: Record<TemplateName, number> = { csr: 3000, server: 4000, ssr: 3000 };
const PORT_LINE = /^PORT=(\d+)[ \t]*$/m;
// NOTE: 우리가 직접 만드는 서명 키만 채운다. (OAUTH_CLIENT_SECRET 처럼 외부에서 발급받는 값은 비워둔다)
const GENERATED_SECRETS = ['AUTH_SECRET'];
const EMPTY_SECRET_LINE = new RegExp(`^(${GENERATED_SECRETS.join('|')})=[ \\t]*(\\r?)$`, 'gm');

const DEFAULT_ROOTS = {
  templateRoot: path.resolve(__dirname, '../template'),
  appsRoot: path.resolve(__dirname, '../../apps'),
};

export interface PackageBuilderOptions {
  /** template/{csr,server,ssr} 가 있는 폴더 (테스트에서 교체) */
  templateRoot?: string;
  /** 앱이 생성될 폴더 (테스트에서 temp 폴더로 교체) */
  appsRoot?: string;
  /** 진행률 / 안내 메시지 출력 여부 */
  silent?: boolean;
}

// NOTE: 템플릿 안에 로컬 설치 흔적이 있더라도 생성될 앱에는 복사하지 않는다.
const IGNORED = new Set([
  'node_modules',
  'dist',
  'yarn.lock',
  '.yarn',
  '.turbo',
  '.env',
  '.env.local',
]);

// NOTE: 루트 workspace 이름과 겹치면 yarn install 이 깨진다. con / nul 등은 Windows 에서 폴더를 만들 수 없다.
const RESERVED_NAMES = new Set([
  'solar',
  'hyeok-solar',
  'packages',
  'apps',
  'con',
  'prn',
  'aux',
  'nul',
  ...Array.from({ length: 9 }, (_, i) => `com${i + 1}`),
  ...Array.from({ length: 9 }, (_, i) => `lpt${i + 1}`),
]);
// NOTE: questions.ts 의 검증과 같은 규칙. create() 를 직접 호출해도 appsRoot 밖에 만들지 않도록 한 번 더 본다.
const VALID_NAME = /^(?=.{1,214}$)[a-z0-9]+(([._]|-+)[a-z0-9]+)*$/;

// NOTE: 템플릿 파일 안의 placeholder. 텍스트 파일 전체에서 치환한다.
const PLACEHOLDER_NAME = /1name1/g;
const PLACEHOLDER_VERSION = /1version1/g;
const TEXT_EXTENSIONS = new Set([
  '.json',
  '.md',
  '.html',
  '.ts',
  '.tsx',
  '.js',
  '.css',
  '.example',
  '.yml',
  '.yaml',
  '.mjs',
  '.cjs',
  '.txt',
  '.dockerignore',
]);
// NOTE: Dockerfile, Dockerfile.prod 처럼 확장자로 판단할 수 없는 텍스트 파일
const isTextFile = (file: string) =>
  path.basename(file).startsWith('Dockerfile') || TEXT_EXTENSIONS.has(path.extname(file));

const readText = (file: string) => fs.readFile(file, 'utf-8').catch(() => undefined);

/** 이미 있는 앱이 dev 에서 뜨는 포트. 알 수 없으면 undefined */
async function appPort(dir: string): Promise<number | undefined> {
  for (const file of ['.env', '.env.example']) {
    const content = await readText(path.join(dir, file));
    // NOTE: dotenv 와 같은 규칙으로 읽는다. (`export PORT=`, `PORT = 1`, 따옴표, 주석, 마지막 값 우선)
    const value = content === undefined ? undefined : dotenv.parse(content).PORT?.trim();
    if (value && /^\d+$/.test(value)) return Number(value);
  }
  // PORT 를 안 적은 앱은 코드 기본값(webpack-dev-server 3000 / Koa 템플릿 4000)으로 뜬다.
  const pkg = await readText(path.join(dir, 'package.json'));
  if (pkg === undefined) return undefined;
  try {
    const { dependencies = {}, devDependencies = {} } = JSON.parse(pkg) as Record<
      string,
      Record<string, string> | undefined
    >;
    const deps = { ...dependencies, ...devDependencies };
    if (deps['webpack-dev-server']) return DEFAULT_PORTS.csr;
    if (deps.next) return DEFAULT_PORTS.ssr;
    if (deps.koa) return DEFAULT_PORTS.server;
  } catch {
    // package.json 이 깨져 있으면 포트를 알 수 없다.
  }
  return undefined;
}

async function listFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const fullPath = path.join(dir, entry.name);
      return entry.isDirectory() ? listFiles(fullPath) : Promise.resolve([fullPath]);
    }),
  );
  return nested.flat();
}

export class PackageBuilder {
  private progressBar = new ProgressBar();

  private readonly templateRoot: string;

  private readonly appsRoot: string;

  private readonly silent: boolean;

  constructor({
    templateRoot = DEFAULT_ROOTS.templateRoot,
    appsRoot = DEFAULT_ROOTS.appsRoot,
    silent = false,
  }: PackageBuilderOptions = {}) {
    this.templateRoot = templateRoot;
    this.appsRoot = appsRoot;
    this.silent = silent;
  }

  async build(answers: Answers): Promise<void> {
    const { renderType, name } = answers;
    let created: CreatedApp;
    switch (renderType) {
      case 'CSR':
        created = await this.create('csr', answers);
        break;
      case 'SERVER':
        created = await this.create('server', answers);
        break;
      case 'SSR':
        created = await this.create('ssr', answers);
        break;
      default:
        throw new Error(`알 수 없는 renderType: ${renderType}`);
    }
    if (!this.silent) this.logOutro(name, renderType, created.port);
  }

  /**
   * 템플릿을 appsRoot/<name> 으로 복사하고 placeholder 를 치환한다.
   * .env.example 이 있으면 다른 앱과 겹치지 않는 PORT 로 .env 도 만든다.
   */
  async create(template: TemplateName, { name, version }: Answers): Promise<CreatedApp> {
    const src = path.join(this.templateRoot, template);
    const dest = path.join(this.appsRoot, name);

    if (!VALID_NAME.test(name)) {
      throw new Error(
        `"${name}" 은(는) 앱 이름으로 쓸 수 없습니다. (소문자, 숫자와 그 사이의 - . _)`,
      );
    }
    if (RESERVED_NAMES.has(name)) {
      throw new Error(`"${name}" 은(는) 예약된 이름입니다. 다른 이름을 사용해주세요.`);
    }
    if (await fsExtra.pathExists(dest)) {
      throw new Error(`apps/${name} 폴더가 이미 존재합니다. 다른 이름을 사용해주세요.`);
    }

    const progress = (value: number) => {
      if (!this.silent) this.progressBar.update(value);
    };
    progress(0);
    // NOTE: 생성 도중 Ctrl-C 로 끊어도 반쯤 만든 폴더를 남기지 않는다. (다음 실행이 "이미 존재" 로 막힘)
    const onInterrupt = () => {
      fsExtra.removeSync(dest);
      process.exit(130);
    };
    process.once('SIGINT', onInterrupt);
    try {
      await fsExtra.copy(src, dest, {
        overwrite: false,
        errorOnExist: true,
        filter: (file) => !IGNORED.has(path.basename(file)),
      });
      progress(50);

      const files = (await listFiles(dest)).filter(isTextFile);
      // NOTE: Promise.all 은 첫 실패에서 바로 reject 돼서, 아직 쓰고 있는 파일이 있는데 폴더를 지우게 된다. (ENOTEMPTY)
      //       전부 끝난 뒤에 첫 에러를 던진다.
      const results = await Promise.allSettled(
        files.map((file) =>
          this.replaceInFile(file, (data) =>
            data.replace(PLACEHOLDER_NAME, name).replace(PLACEHOLDER_VERSION, version),
          ),
        ),
      );
      const failed = results.find(
        (result): result is PromiseRejectedResult => result.status === 'rejected',
      );
      if (failed) throw failed.reason;
      const port = await this.writeEnv(dest, DEFAULT_PORTS[template], name);
      if (!this.silent) this.progressBar.done();
      return { path: dest, port };
    } catch (error) {
      // NOTE: 중간에 실패하면 반쯤 만들어진 폴더를 남기지 않는다.
      await fsExtra.remove(dest);
      throw error;
    } finally {
      process.off('SIGINT', onInterrupt);
    }
  }

  /**
   * 다른 앱들이 dev 에서 쓰는 PORT 목록.
   * `.env` -> `.env.example` -> (둘 다 PORT 가 없으면) 템플릿 코드 기본값 순으로 본다.
   */
  private async usedPorts(exceptName: string): Promise<Set<number>> {
    const entries = await fs.readdir(this.appsRoot, { withFileTypes: true }).catch(() => []);
    const ports = await Promise.all(
      entries
        .filter((entry) => entry.name !== exceptName)
        .map(async (entry) => {
          const dir = path.join(this.appsRoot, entry.name);
          // NOTE: 심볼릭 링크로 연결한 앱도 포함한다.
          const isDir = await fs.stat(dir).then(
            (stat) => stat.isDirectory(),
            () => false,
          );
          return isDir ? appPort(dir) : undefined;
        }),
    );
    return new Set(ports.filter((port): port is number => port !== undefined));
  }

  /** .env.example -> .env 복사 + 빈 PORT 할당. 할당한 포트를 반환한다. */
  private async writeEnv(
    dest: string,
    basePort: number,
    name: string,
  ): Promise<number | undefined> {
    const example = await fs
      .readFile(path.join(dest, '.env.example'), 'utf-8')
      .catch(() => undefined);
    if (example === undefined) return undefined;
    const used = await this.usedPorts(name);
    let port = basePort;
    while (used.has(port)) port += 1;
    const withPort = PORT_LINE.test(example)
      ? example.replace(PORT_LINE, `PORT=${port}`)
      : `${example.replace(/\n?$/, '\n')}PORT=${port}\n`;
    // NOTE: 비어 있는 AUTH_SECRET= 등은 앱마다 다른 랜덤 값으로 채운다. (.env 는 git 에 올라가지 않음)
    const env = withPort.replace(
      EMPTY_SECRET_LINE,
      (_line, key: string, cr: string) => `${key}=${randomBytes(32).toString('hex')}${cr}`,
    );
    await fs.writeFile(path.join(dest, '.env'), env, { encoding: 'utf-8', flag: 'wx' });
    return port;
  }

  private async replaceInFile(filePath: string, replacer: (data: string) => string): Promise<void> {
    const data = await fs.readFile(filePath, 'utf-8');
    const replaced = replacer(data);
    if (replaced !== data) await fs.writeFile(filePath, replaced, 'utf-8');
  }

  // prettier-ignore
  private logOutro(name: string, renderType: Answers['renderType'], port?: number): void {
    console.log(colors.cyan('\n/********************************************/'));
    console.log(colors.cyan('   Project setup is done. 🌞'));
    console.log(colors.cyan(`   apps/${name} 가 생성되었습니다.`));
    if (port) console.log(colors.cyan(`   apps/${name}/.env 를 만들고 PORT=${port} 를 할당했습니다.`));
    console.log(colors.cyan('/********************************************/\n'));
    // NOTE: PORT 만 자동으로 정하므로, 프론트/서버를 서로 연결하는 값은 직접 맞춰야 한다.
    if (renderType === 'SSR')
      console.log(
        colors.yellow(`  ※ 호출할 API 서버 주소는 apps/${name}/.env 의 API_URL 에서 바꾸세요.\n`),
      );
    if (renderType === 'CSR') console.log(colors.yellow(`  ※ 호출할 API 서버 주소는 apps/${name}/.env 의 API_HOST 에서 바꾸세요.\n`));
    if (renderType === 'SERVER') console.log(colors.yellow(`  ※ 프론트 주소는 apps/${name}/.env 의 CORS_ORIGIN 에 넣으세요. (비우면 개발 환경에서는 모두 허용)\n`));
    console.log('  다음 단계:');
    console.log(colors.gray('    yarn install'));
    console.log(colors.gray(`    yarn workspace ${name} start:dev\n`));
  }
}
