#!/usr/bin/env node
// Regenerates src/openapi.ts from apps/api's OpenAPI document.
// §2.1.4: "Kenapa monorepo?" — contracts are generated from the backend's
// OpenAPI spec so a breaking API change fails frontend typecheck in CI,
// not at runtime during a demo. Run `npm run swagger:generate -w apps/api`
// first so apps/api/openapi.json exists.
const { existsSync, mkdirSync } = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const specPath = path.join(__dirname, '..', '..', '..', 'apps', 'api', 'openapi.json');
const outDir = path.join(__dirname, '..', 'src');
const outFile = path.join(outDir, 'openapi.ts');

if (!existsSync(specPath)) {
  console.error(
    `[contracts] ${specPath} not found. Run "npm run swagger:generate -w apps/api" first.`,
  );
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });

execFileSync(
  'npx',
  ['openapi-typescript', specPath, '-o', outFile],
  { stdio: 'inherit', shell: process.platform === 'win32' },
);
