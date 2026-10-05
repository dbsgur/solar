import fs from 'fs/promises';
import path from 'path';
import colors from 'colors/safe';
import fsExtra from 'fs-extra';
import { Answers } from '../types/Prompt';
import { ProgressBar } from './ProgressBar';

type TemplateName = 'csr' | 'server';

export interface CreatedApp {
  /** 생성된 앱 폴더 */
  path: string;
  /** .env 에 할당한 PORT (템플릿에 .env.example 이 없으면 undefined) */
  port?: number;
}

// NOTE: 템플릿별 기본 포트. 이미 다른 앱이 쓰고 있으면 1씩 올린다.
const DEFAULT_PORTS: Record<TemplateName, number> = { csr: 3000, server: 4000 };
const PORT_LINE = /^PORT=(\d+)[ \t]*$/m;

const DEFAULT_ROOTS = {
  templateRoot: path.resolve(__dirname, '../template'),
  appsRoot: path.resolve(__dirname, '../../apps'),
};

export interface PackageBuilderOptions {
  /** template/{csr,server} 가 있는 폴더 (테스트에서 교체) */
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

// NOTE: 루트 workspace 이름과 겹치면 yarn install 이 깨진다.
const RESERVED_NAMES = new Set(['solar', 'hyeok-solar', 'packages', 'apps']);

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
]);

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
        if (this.silent) return;
        console.log(
          colors.yellow("\nSSR은 Next.js를 쓰세요. I don't make it better than NEXT.JS. 😁"),
        );
        console.log(colors.gray('  yarn dlx create-next-app apps/' + name));
        return;
      default:
        throw new Error(`알 수 없는 renderType: ${renderType}`);
    }
    if (!this.silent) this.logOutro(name, created.port);
  }

  /**
   * 템플릿을 appsRoot/<name> 으로 복사하고 placeholder 를 치환한다.
   * .env.example 이 있으면 다른 앱과 겹치지 않는 PORT 로 .env 도 만든다.
   */
  async create(template: TemplateName, { name, version }: Answers): Promise<CreatedApp> {
    const src = path.join(this.templateRoot, template);
    const dest = path.join(this.appsRoot, name);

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
    try {
      await fsExtra.copy(src, dest, {
        overwrite: false,
        errorOnExist: true,
        filter: (file) => !IGNORED.has(path.basename(file)),
      });
      progress(50);

      const files = (await listFiles(dest)).filter((file) =>
        TEXT_EXTENSIONS.has(path.extname(file)),
      );
      await Promise.all(
        files.map((file) =>
          this.replaceInFile(file, (data) =>
            data.replace(PLACEHOLDER_NAME, name).replace(PLACEHOLDER_VERSION, version),
          ),
        ),
      );
      const port = await this.writeEnv(dest, DEFAULT_PORTS[template], name);
      if (!this.silent) this.progressBar.done();
      return { path: dest, port };
    } catch (error) {
      // NOTE: 중간에 실패하면 반쯤 만들어진 폴더를 남기지 않는다.
      await fsExtra.remove(dest);
      throw error;
    }
  }

  /** 다른 앱들의 .env (없으면 .env.example) 에 적힌 PORT 목록 */
  private async usedPorts(exceptName: string): Promise<Set<number>> {
    const used = new Set<number>();
    const entries = await fs.readdir(this.appsRoot, { withFileTypes: true }).catch(() => []);
    await Promise.all(
      entries
        .filter((entry) => entry.isDirectory() && entry.name !== exceptName)
        .map(async (entry) => {
          for (const file of ['.env', '.env.example']) {
            const content = await fs
              .readFile(path.join(this.appsRoot, entry.name, file), 'utf-8')
              .catch(() => undefined);
            if (content === undefined) continue;
            const match = PORT_LINE.exec(content);
            if (match) used.add(Number(match[1]));
            // NOTE: .env 가 있으면 그게 실제 값이므로 .env.example 은 보지 않는다.
            return;
          }
        }),
    );
    return used;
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
    const env = PORT_LINE.test(example)
      ? example.replace(PORT_LINE, `PORT=${port}`)
      : `${example.replace(/\n?$/, '\n')}PORT=${port}\n`;
    await fs.writeFile(path.join(dest, '.env'), env, { encoding: 'utf-8', flag: 'wx' });
    return port;
  }

  private async replaceInFile(filePath: string, replacer: (data: string) => string): Promise<void> {
    const data = await fs.readFile(filePath, 'utf-8');
    const replaced = replacer(data);
    if (replaced !== data) await fs.writeFile(filePath, replaced, 'utf-8');
  }

  // prettier-ignore
  private logOutro(name: string, port?: number): void {
    console.log(colors.cyan('\n/********************************************/'));
    console.log(colors.cyan('   Project setup is done. 🌞'));
    console.log(colors.cyan(`   apps/${name} 가 생성되었습니다.`));
    if (port) console.log(colors.cyan(`   apps/${name}/.env 를 만들고 PORT=${port} 를 할당했습니다.`));
    console.log(colors.cyan('/********************************************/\n'));
    console.log('  다음 단계:');
    console.log(colors.gray('    yarn install'));
    console.log(colors.gray(`    yarn workspace ${name} start:dev\n`));
  }
}
