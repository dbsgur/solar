import readline from 'readline';
import colors from 'colors/safe';
import { IQuestionInfo } from '../types/Prompt';

const HIDE_CURSOR = '\x1B[?25l';
const SHOW_CURSOR = '\x1B[?25h';

export class Selection {
  private index = 0;

  constructor(private readonly questionInfo: IQuestionInfo) {}

  private get choices(): string[] {
    return this.questionInfo.choices ?? [];
  }

  ask(): Promise<string> {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) {
      return Promise.reject(
        new Error(
          `TTY가 아닌 환경에서는 선택지를 고를 수 없습니다. --${this.questionInfo.key} 옵션을 사용해주세요.`,
        ),
      );
    }

    stdout.write(`🍓 ${colors.green(this.questionInfo.question)}\n`);
    stdout.write(HIDE_CURSOR);
    // NOTE: 어떤 경로로 종료되든 커서는 복구한다.
    process.once('exit', () => stdout.write(SHOW_CURSOR));
    this.render(false);

    readline.emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();

    return new Promise((resolve) => {
      const cleanup = () => {
        stdin.removeListener('keypress', onKeypress);
        stdin.setRawMode(false);
        stdin.pause();
        stdout.write(SHOW_CURSOR);
      };

      const onKeypress = (_: string, key: readline.Key | undefined) => {
        if (!key) return;
        if (key.ctrl && key.name === 'c') {
          cleanup();
          process.exit(130);
        }
        switch (key.name) {
          case 'up':
          case 'k':
            this.index = (this.index - 1 + this.choices.length) % this.choices.length;
            this.render(true);
            break;
          case 'down':
          case 'j':
            this.index = (this.index + 1) % this.choices.length;
            this.render(true);
            break;
          case 'return':
          case 'enter':
            cleanup();
            resolve(this.choices[this.index]);
            break;
          default:
        }
      };

      stdin.on('keypress', onKeypress);
    });
  }

  private render(redraw: boolean): void {
    const { stdout } = process;
    if (redraw) {
      readline.moveCursor(stdout, 0, -this.choices.length);
      readline.clearScreenDown(stdout);
    }
    this.choices.forEach((choice, i) => {
      stdout.write(i === this.index ? colors.cyan(`❯ ${choice}\n`) : `  ${choice}\n`);
    });
  }
}
