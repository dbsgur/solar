import { IQuestionInfo } from './types';

export const questions: IQuestionInfo[] = [
  {
    key: 'name',
    type: 'input',
    question: '프로젝트 이름을 설정해주세요 (예: my-app): \n',
    // NOTE: apps/<name> 폴더명 / npm 패키지명 / Docker 이미지명으로 쓰이므로 셋 다 허용하는 형태만 받는다.
    //       (scope·경로 문자 금지, 구분자 . _ - 는 영숫자 사이에 하나씩만, 최대 214자)
    validation: '^(?=.{1,214}$)[a-z0-9]+(([._]|-+)[a-z0-9]+)*$',
    errMsg:
      '유효하지 않은 프로젝트 이름입니다. (소문자, 숫자와 그 사이의 - . _ 만 사용 가능. 예: my-app)',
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
