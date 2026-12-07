import fs from 'fs/promises';
import path from 'path';
import colors from 'colors/safe';
import fsExtra from 'fs-extra';
import { Answers } from '../types/Prompt';
import { ProgressBar } from './ProgressBar';

type TemplateName = 'csr' | 'server';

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
    switch (renderType) {
      case 'CSR':
        await this.create('csr', answers);
        break;
      case 'SERVER':
        await this.create('server', answers);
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
    if (!this.silent) this.logOutro(name);
  }

  /** 템플릿을 appsRoot/<name> 으로 복사하고 placeholder 를 치환한다. 생성된 경로를 반환한다. */
  async create(template: TemplateName, { name, version }: Answers): Promise<string> {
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
      if (!this.silent) this.progressBar.done();
      return dest;
    } catch (error) {
      // NOTE: 중간에 실패하면 반쯤 만들어진 폴더를 남기지 않는다.
      await fsExtra.remove(dest);
      throw error;
    }
  }

  private async replaceInFile(filePath: string, replacer: (data: string) => string): Promise<void> {
    const data = await fs.readFile(filePath, 'utf-8');
    const replaced = replacer(data);
    if (replaced !== data) await fs.writeFile(filePath, replaced, 'utf-8');
  }

  // prettier-ignore
  private logOutro(name: string): void {
    console.log(colors.cyan('\n/********************************************/'));
    console.log(colors.cyan('   Project setup is done. 🌞'));
    console.log(colors.cyan(`   apps/${name} 가 생성되었습니다.`));
    console.log(colors.cyan('/********************************************/\n'));
    console.log('  다음 단계:');
    console.log(colors.gray('    yarn install'));
    console.log(colors.gray(`    yarn workspace ${name} start:dev\n`));
  }
}
