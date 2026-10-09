module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  extends: ['airbnb', 'airbnb/hooks', 'prettier'],
  plugins: ['@typescript-eslint', 'prettier'],
  rules: {
    'prettier/prettier': 'error',
    'no-underscore-dangle': 'off',
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'no-param-reassign': ['error', { props: false }],
    'react/state-in-constructor': 'off',
    'no-unused-vars': 'off',
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    'no-use-before-define': 'off',
    'no-shadow': 'off',
    'react/jsx-filename-extension': [1, { extensions: ['.ts', '.tsx'] }],
    'react/react-in-jsx-scope': 'off',
    'react/require-default-props': 'off',
    // NOTE: props 타입은 TypeScript 가 검사한다.
    'react/prop-types': 'off',
    'react/jsx-props-no-spreading': 'off',
    'import/prefer-default-export': 'off',
    'import/no-unresolved': 'error',
    'react/no-unknown-property': ['error', { ignore: ['css', 'className'] }],
    'arrow-body-style': 'off',
    'import/extensions': [
      'error',
      'ignorePackages',
      { js: 'never', jsx: 'never', ts: 'never', tsx: 'never' },
    ],
    'import/order': [
      'error',
      {
        groups: ['builtin', 'external', 'internal', ['parent', 'sibling', 'index']],
        alphabetize: { order: 'asc', caseInsensitive: true },
      },
    ],
  },
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
  },
  settings: {
    'import/resolver': {
      webpack: { config: 'webpack.config.js' },
    },
  },
  env: {
    browser: true,
    es2022: true,
  },
  overrides: [
    {
      // NOTE: 타입 정보가 필요한 규칙은 tsconfig 에 포함된 TS 파일(src, test)에만 적용한다.
      //       (.eslintrc.js / webpack.config.js 같은 설정 파일은 tsconfig 밖이라 제외)
      files: ['*.ts', '*.tsx'],
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: __dirname,
      },
      rules: {
        // NOTE: 타입 정보가 필요한 규칙. Promise 를 놓치면 에러가 조용히 사라진다.
        '@typescript-eslint/no-floating-promises': [
          'error',
          {
            // node:test 의 describe / it (+ .skip / .todo / .only, suite) 은 Promise 를 반환하지만 await 할 필요가 없다.
            // NOTE: 이름 기반이라 하위 테스트 `t.test(...)` 의 await 누락은 잡지 못한다. 하위 테스트는 항상 await 할 것.
            allowForKnownSafeCalls: [
              {
                from: 'package',
                package: 'node:test',
                name: ['describe', 'it', 'test', 'suite', 'skip', 'todo', 'only'],
              },
            ],
          },
        ],
        // JSX 의 onClick={async () => ...} 는 흔한 패턴이라 허용한다.
        '@typescript-eslint/no-misused-promises': [
          'error',
          { checksVoidReturn: { attributes: false } },
        ],
        '@typescript-eslint/await-thenable': 'error',
        '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      },
    },
    {
      // NOTE: 테스트는 node:test 로 node 에서 돈다.
      files: ['test/**/*.ts'],
      env: { node: true },
    },
  ],
  // NOTE: webpack DefinePlugin 으로 주입되는 상수
  globals: {
    __API_HOST__: 'readonly',
    __COMMIT_HASH__: 'readonly',
  },
};
