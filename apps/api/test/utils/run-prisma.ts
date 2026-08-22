import { execFileSync } from 'node:child_process';

/**
 * Runs `npx prisma <args>` against the given DATABASE_URL.
 *
 * Windows gotcha: `execFileSync('npx', ...)` fails with ENOENT (or EINVAL if
 * you resolve to npx.cmd but omit shell) unless `shell: true` is passed —
 * npx isn't directly executable on Windows without going through the shell.
 */
export function runPrisma(args: string[], databaseUrl: string): void {
  execFileSync('npx', ['prisma', ...args], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}
