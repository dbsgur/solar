import { IQuestionInfo } from './types';

export const questions: IQuestionInfo[] = [
  {
    key: 'name',
    type: 'input',
    question: '프로젝트 이름을 설정해주세요 (예: my-app): \n',
    // NOTE: apps/<name> 폴더명으로 쓰이므로 scope(@foo/)나 경로 문자는 허용하지 않는다.
    validation: '^[a-z0-9][a-z0-9-._~]*$',
    errMsg: '유효하지 않은 프로젝트 이름입니다. (소문자, 숫자, -._~ 만 사용 가능)',
    required: true,
  },
  {
    key: 'version',
    type: 'input',
    question: '버전을 입력해주세요 (default: 1.0.0): \n',
    validation: '^\\d+\\.\\d+\\.\\d+$',
    errMsg: '유효하지 않은 버전입니다. (예: 1.0.0)',
    default: '1.0.0',
  },
  {
    key: 'renderType',
    type: 'list',
    choices: ['CSR', 'SERVER', 'SSR'],
    question: 'CSR, SERVER, SSR 중에 선택해주세요 (↑/↓, Enter):',
  },
];
