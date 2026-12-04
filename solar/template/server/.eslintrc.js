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
};
