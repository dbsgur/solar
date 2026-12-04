import readline from 'readline';
import colors from 'colors/safe';
import { Answers, IQuestionInfo } from '../types/Prompt';
import { normalizeAnswer, validateAnswers } from './args';
import { PackageBuilder } from './PackageBuilder';
import { Selection } from './Selection';
import { LineReader, TextInput } from './TextInput';

export class Prompt {
  private questions: IQuestionInfo[] = [];

  private answers: Answers = {};

  private packageBuilder = new PackageBuilder();

  setQuestions(questions: IQuestionInfo[]): this {
    this.questions = questions;
    return this;
  }

  // prettier-ignore
  logIntro() {
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@@$$@@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@#,,#@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@:  :@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@=    =@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@*.--.=@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@####@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@#***$@@@@@@@@@@@@@@@@@@@@@@@@$***#@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@*   ,#@@@@@@@@@@@@@@@@@@@@@@#,   *@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@*   ;@@@@@@@@@*.  .*@@@@@@@@@;   *@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@*  :@@@@@@$;     .    ;$@@@@@@:    @@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@$,;@@@@@$;      :=!;;-  ;$@@@@@;   @@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@#@@@@@=.       ,,~#@#$. .=@@@@@! @@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@#              -@@:  #@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@=                 !@=. =@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@$.                  :@= .$@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@;                    :@: ;@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@$                      !@. $@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@;                       @$ ;@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@                        -#- @@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@                         @; @@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@==@@@@*                         #; *@@@@*=@@@@`));
    console.log(colors.cyan(`@@#: .#@@@.                         ~! .@@@#. :#@@`));
    console.log(colors.cyan(`@$,  -#@@@            YUN           ,=. @@@#-  ,$@`));
    console.log(colors.cyan(`@$,  -#@@#           HYEOK          ,:  @@@#-  ,$@`));
    console.log(colors.cyan(`@@#: .#@@                              .@@@#. :#@@`));
    console.log(colors.cyan(`@@@@==@@@                              *@@@@==@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@,                            @@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@                            @@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@;                          ;@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@$                          $@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@                          ;@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@                         .$@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@                        =@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@#                    #@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@#@@@@@=.                .=@@@@@#@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@$,;@@@@@$;              ;$@@@@@;,$@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@*  :@@@@@@$;          ;$@@@@@@:  *@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@*   ;@@@@@@@@@*.  .*@@@@@@@@@;   *@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@*   ,#@@@@@@@@@@@@@@@@@@@@@@#,   *@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@#***$@@@@@@@@@@@@@@@@@@@@@@@@$***#@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@####@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@=.--.*@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@=    =@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@:  :@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@#,,#@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@@$$@@@@@@@@@@@@@@@@@@@@@@@@`));
    console.log(colors.cyan(`@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\n`));
  }

  private rl: readline.Interface | null = null;

  private reader: LineReader | null = null;

  private getReader(): LineReader {
    if (!this.rl || !this.reader) {
      this.rl = readline.createInterface({ input: process.stdin, output: process.stdout });
      this.rl.on('SIGINT', () => {
        process.stdout.write('\n');
        process.exit(130);
      });
      this.reader = new LineReader(this.rl);
    }
    return this.reader;
  }

  private closeReadline(): void {
    this.rl?.removeAllListeners('close');
    this.rl?.close();
    this.rl = null;
    this.reader = null;
  }

  private ask(question: IQuestionInfo): Promise<string> {
    if (question.type === 'list') {
      // NOTE: Selection 은 raw mode 로 stdin 을 직접 읽으므로 readline 을 먼저 닫는다.
      this.closeReadline();
      return new Selection(question).ask();
    }
    return new TextInput(question, this.getReader()).ask();
  }

  /**
   * @param preset CLI 인자로 미리 받은 값. 유효한 값은 질문을 건너뛴다.
   */
  async start(preset: Answers = {}): Promise<void> {
    this.logIntro();
    try {
      // eslint-disable-next-line no-restricted-syntax
      for (const question of this.questions) {
        const presetValue = preset[question.key];
        let answer: string | null = null;
        if (presetValue !== undefined) {
          try {
            answer = normalizeAnswer(question, presetValue);
            console.log(`✅ ${colors.green(question.key)}: ${answer}`);
          } catch (error) {
            console.log(colors.red(`🚨 ${(error as Error).message}`));
          }
        }
        // eslint-disable-next-line no-await-in-loop
        this.answers[question.key] = answer ?? (await this.ask(question));
      }
    } finally {
      this.closeReadline();
    }
    await this.packageBuilder.build(validateAnswers(this.questions, this.answers));
  }
}
