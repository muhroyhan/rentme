import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { GenericContainer, StartedTestContainer } from 'testcontainers';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { runPrisma } from './run-prisma';

/**
 * Boots the real stack once per suite: real Postgres + real Redis via
 * Testcontainers, real migrations, and the actual Nest+Fastify app from
 * `main.ts` — same pipes, same global filter, same globally bound guards.
 *
 * Deliberately not a mocked module: the S1 gates are about what the *deployed*
 * surface does (a 403 that the guard really produced, an envelope the real
 * filter really rendered), and a hand-assembled testing module can pass while
 * the shipped app fails.
 */
export interface TestAppContext {
  app: NestFastifyApplication;
  baseUrl: string;
  databaseUrl: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  request: any;
  stop: () => Promise<void>;
}

export async function startTestApp(dbName: string): Promise<TestAppContext> {
  const pg = await new PostgreSqlContainer('postgres:16-alpine')
    .withDatabase(dbName)
    .withUsername('rentme')
    .withPassword('rentme')
    .start();
  const redis = await new GenericContainer('redis:7-alpine').withExposedPorts(6379).start();

  const databaseUrl = pg.getConnectionUri();
  process.env.DATABASE_URL = databaseUrl;
  process.env.REDIS_URL = `redis://${redis.getHost()}:${redis.getMappedPort(6379)}`;
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET ??= 'integration-test-secret';

  runPrisma(['migrate', 'deploy'], databaseUrl);

  // Imported after the env vars are set, so PrismaClient and BullMQ pick up the
  // container's real host/port rather than module-load-time values.
  const request = (await import('supertest')).default;
  const { buildApp } = await import('../../src/main');
  const app = await buildApp();
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  return {
    app,
    baseUrl: '/api/v1',
    databaseUrl,
    request,
    stop: async () => {
      await app.close();
      await redis.stop();
      await pg.stop();
    },
  };
}

let sequence = 0;

/** A fresh, unique registration payload — suites share one database. */
export function newAccount(overrides: Partial<Record<string, string>> = {}) {
  sequence += 1;
  const unique = `${Date.now()}${sequence}`.slice(-10);
  return {
    email: `user${unique}@rentme.test`,
    password: 'demo1234',
    full_name: 'Test User',
    phone_number: `08${unique}`,
    ...overrides,
  };
}

export type { StartedPostgreSqlContainer, StartedTestContainer };
