/** @type {import('jest').Config} */
module.exports = {
  testTimeout: 120_000,
  // C7 / §5.3.2 gate: branch coverage of domain/ must stay >= 90% — this is
  // the layer that carries business rules, so an uncovered branch there is
  // an uncovered business rule, not just an uncovered line.
  collectCoverageFrom: ['<rootDir>/src/domain/**/*.ts', '!<rootDir>/src/domain/**/*.spec.ts'],
  coverageThreshold: {
    './src/domain/': { branches: 90, functions: 90, lines: 90, statements: 90 },
  },
  projects: [
    {
      displayName: 'unit',
      preset: 'ts-jest',
      testEnvironment: 'node',
      rootDir: '.',
      testMatch: ['<rootDir>/src/**/*.spec.ts'],
    },
    {
      displayName: 'integration',
      preset: 'ts-jest',
      testEnvironment: 'node',
      rootDir: '.',
      testMatch: ['<rootDir>/test/**/*.int-spec.ts'],
    },
  ],
};
