/* eslint-env node */
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',          // allow import/export
    extraFileExtensions: ['.vue'], // so <script lang="ts"> in Vue is picked up
  },
  extends: [
    // Vue + JS rules
    'plugin:vue/vue3-essential',
    'eslint:recommended',
    // TypeScript rules
    'plugin:@typescript-eslint/recommended'
  ],
  plugins: [
    'vue',
    '@typescript-eslint'
  ],
  env: {
    browser: true,
    node: true,
    es6: true
  },
  rules: {
    'indent': ['error', 4],
    'vue/multi-word-component-names': 'off',
    // plus any TS-specific overrides:
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
  },
  settings: {
    'vue/setup-compiler-macros': true
  }
}