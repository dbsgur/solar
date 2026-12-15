import { Answers, IQuestionInfo } from '../types/Prompt';
import { validateInput } from './TextInput';

const ALIASES: Record<string, string> = {
  n: 'name',
  v: 'version',
  t: 'renderType',
  type: 'renderType',
  h: 'help',
};

export const HELP = `
Usage: yarn solar [options]

  -n, --name <name>         앱 이름 (apps/<name> 으로 생성)
  -t, --type <csr|server|ssr>   템플릿 종류 (ssr = Next.js App Router)
  -v, --version <x.y.z>     package.json version (default: 1.0.0)
  -h, --help                도움말

옵션을 모두 넘기면 프롬프트 없이 바로 생성합니다.
  yarn solar --name my-web --type csr
`;

/**
 * `--name my-app --version 1.0.0 --type csr` / `--name=my-app` 형태의 인자를 파싱한다.
 * @param knownKeys 허용하는 키 목록 (help 는 항상 허용)
 */
export function parseArgs(argv: string[], knownKeys: string[]): Answers {
  const answers: Answers = {};
  const allowed = new Set([...knownKeys, 'help']);

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('-')) throw new Error(`알 수 없는 인자입니다: ${arg}`);

    const body = arg.replace(/^-+/, '');
    const eq = body.indexOf('=');
    const rawKey = eq === -1 ? body : body.slice(0, eq);
    const key = ALIASES[rawKey] ?? rawKey;
    if (!allowed.has(key)) throw new Error(`알 수 없는 옵션입니다: ${arg}`);

    if (key === 'help') {
      answers.help = 'true';
    } else if (eq !== -1) {
      answers[key] = body.slice(eq + 1);
    } else {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('-'))
        throw new Error(`${arg} 옵션에 값이 필요합니다.`);
      answers[key] = next;
      i += 1;
    }
  }
  return answers;
}

/**
 * 값 하나를 질문 정의에 맞춰 정규화한다. 유효하지 않으면 Error를 던진다.
 */
export function normalizeAnswer(question: IQuestionInfo, value: string | undefined): string {
  if (question.type === 'list') {
    const target = (value ?? question.default ?? '').toLowerCase();
    const choice = question.choices?.find((c) => c.toLowerCase() === target);
    if (!choice) {
      throw new Error(
        `--${question.key} 값은 ${question.choices?.join(', ')} 중 하나여야 합니다. (입력: ${value})`,
      );
    }
    return choice;
  }
  const error = validateInput(question, value ?? '');
  if (error) throw new Error(`--${question.key}: ${error}`);
  return value || question.default || '';
}

/**
 * 인자로 받은 값을 질문 정의(정규식, 선택지, 기본값)에 맞춰 검증/정규화한다.
 */
export function validateAnswers(questions: IQuestionInfo[], preset: Answers): Answers {
  return Object.fromEntries(questions.map((q) => [q.key, normalizeAnswer(q, preset[q.key])]));
}
