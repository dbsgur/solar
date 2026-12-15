module.exports = {
    root: true,
    parser: '@typescript-eslint/parser',
    extends: ['airbnb-base', 'prettier'],
    plugins: ['@typescript-eslint', 'prettier'],
    rules: {
        'prettier/prettier': 'error',
        'no-underscore-dangle': 'off',
        'no-console': 'off',
        'class-methods-use-this': 'off',
        'no-useless-constructor': 'off',
        'no-empty-function': 'off',
        'no-unused-vars': 'off',
        '@typescript-eslint/no-unused-vars': [
            'warn',
            { argsIgnorePattern: '^_' },
        ],
        'import/prefer-default-export': 'off',
        'import/no-unresolved': 'error',
        'arrow-body-style': 'off',
        'import/extensions': [
            'error',
            'ignorePackages',
            { js: 'never', ts: 'never' },
        ],
        'import/order': [
            'error',
            {
                groups: [
                    'builtin',
                    'external',
                    'internal',
                    ['parent', 'sibling', 'index'],
                ],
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
            typescript: { project: './tsconfig.json' },
        },
    },
    env: {
        node: true,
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
                                name: [
                                    'describe',
                                    'it',
                                    'test',
                                    'suite',
                                    'skip',
                                    'todo',
                                    'only',
                                ],
                            },
                        ],
                    },
                ],
                '@typescript-eslint/no-misused-promises': 'error',
                '@typescript-eslint/await-thenable': 'error',
                '@typescript-eslint/no-unnecessary-type-assertion': 'error',
            },
        },
    ],
};
