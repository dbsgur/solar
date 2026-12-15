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
