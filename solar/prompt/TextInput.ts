import readline from 'readline';
import colors from 'colors/safe';
import { IQuestionInfo } from '../types/Prompt';

/**
 * 값이 유효하면 null, 아니면 에러 메시지를 반환한다.
 */
export function validateInput(questionInfo: IQuestionInfo, answer: string): string | null {
  if (!answer) {
    if (questionInfo.default !== undefined) return null;
    if (questionInfo.required) return '값을 채워넣어 주세요';
    return null;
  }
  if (questionInfo.validation && !new RegExp(questionInfo.validation).test(answer)) {
    return questionInfo.errMsg ?? '유효하지 않은 값입니다.';
  }
  return null;
}

/**
 * readline 의 `question()` 은 대기 중인 질문이 없을 때 들어온 줄을 버린다.
 * 파이프 입력(`printf 'a\nb\n' | yarn solar`)에서 줄이 유실되지 않도록 직접 버퍼링한다.
 */
export class LineReader {
  private buffer: string[] = [];

  private waiter: { resolve: (line: string) => void; reject: (error: Error) => void } | null = null;

  private closed = false;

  constructor(private readonly rl: readline.Interface) {
    rl.on('line', (line) => {
      if (this.waiter) {
        const { resolve } = this.waiter;
        this.waiter = null;
        resolve(line);
      } else {
        this.buffer.push(line);
      }
    });
    rl.on('close', () => {
      this.closed = true;
      this.waiter?.reject(new Error('입력이 종료되었습니다. (EOF)'));
      this.waiter = null;
    });
  }

  read(prompt: string): Promise<string> {
    this.rl.setPrompt(prompt);
    this.rl.prompt();
    const line = this.buffer.shift();
    if (line !== undefined) {
      if (!process.stdin.isTTY) process.stdout.write(`${line}\n`);
      return Promise.resolve(line);
    }
    if (this.closed) return Promise.reject(new Error('입력이 종료되었습니다. (EOF)'));
    return new Promise((resolve, reject) => {
      this.waiter = { resolve, reject };
    });
  }
}

export class TextInput {
  constructor(
    private readonly questionInfo: IQuestionInfo,
    private readonly reader: LineReader,
  ) {}

  async ask(): Promise<string> {
    // eslint-disable-next-line no-constant-condition
    while (true) {
      // eslint-disable-next-line no-await-in-loop
      const answer = (
        await this.reader.read(`🎩 ${colors.green(this.questionInfo.question)}`)
      ).trim();
      const error = validateInput(this.questionInfo, answer);
      if (!error) {
        // NOTE: 입력이 있으면 입력값, 없을 때만 default를 사용한다.
        return answer || this.questionInfo.default || '';
      }
      process.stdout.write(colors.red(`🚨 ${error}\n`));
    }
  }
}
