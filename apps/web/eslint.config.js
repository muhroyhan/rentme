const eslintBase = require('../../packages/config/eslint-base');
const nextCoreWebVitals = require('eslint-config-next/core-web-vitals');

module.exports = [
  ...eslintBase,
  ...nextCoreWebVitals,
  {
    languageOptions: {
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: __dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  {
    // Config files stay CommonJS (Next.js/Tailwind/PostCSS require it) —
    // exempt them from the TS-oriented require-imports rule.
    files: ['*.config.js', 'postcss.config.js'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    ignores: ['.next/**', 'node_modules/**', 'playwright-report/**', 'test-results/**'],
  },
];
