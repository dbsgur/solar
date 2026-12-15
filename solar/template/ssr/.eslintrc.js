module.exports = {
  root: true,
  extends: ['next/core-web-vitals', 'next/typescript', 'prettier'],
  plugins: ['prettier'],
  rules: {
    'prettier/prettier': 'error',
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
  },
  settings: {
    // NOTE: 레포 루트에서 eslint 를 돌려도(lint-staged) 이 앱의 src/app 을 찾도록
    next: { rootDir: __dirname },
  },
  overrides: [
    {
      // node 로 직접 실행하는 CommonJS 스크립트
      files: ['scripts/**/*.cjs'],
      env: { node: true },
      rules: { '@typescript-eslint/no-require-imports': 'off' },
    },
    {
      // NOTE: 타입 정보가 필요한 규칙은 tsconfig 에 포함된 TS 파일(src, test)에만 적용한다.
      files: ['*.ts', '*.tsx'],
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: __dirname,
      },
      rules: {
        '@typescript-eslint/no-floating-promises': [
          'error',
          {
            // node:test 의 describe / it (+ .skip / .todo / .only, suite) 은 await 할 필요가 없다.
            allowForKnownSafeCalls: [
              {
                from: 'package',
                package: 'node:test',
                name: ['describe', 'it', 'test', 'suite', 'skip', 'todo', 'only'],
              },
            ],
          },
        ],
        '@typescript-eslint/no-misused-promises': [
          'error',
          { checksVoidReturn: { attributes: false } },
        ],
        '@typescript-eslint/await-thenable': 'error',
      },
    },
  ],
};
