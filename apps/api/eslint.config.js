const eslintBase = require('../../packages/config/eslint-base');
const eslintDomainPurity = require('../../packages/config/eslint-domain-purity');

module.exports = [
  ...eslintBase,
  ...eslintDomainPurity,
  {
    files: ['src/**/*.ts', 'test/**/*.ts', 'scripts/**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: __dirname,
      },
    },
  },
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'generated/**',
      'openapi.json',
      'eslint.config.js',
      'jest.config.js',
    ],
  },
];
