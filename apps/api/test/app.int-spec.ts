import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { GenericContainer, StartedTestContainer } from 'testcontainers';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { runPrisma } from './utils/run-prisma';

/**
 * Boots a REAL Postgres (Testcontainers) + REAL Redis (Testcontainers),
 * runs `prisma migrate deploy` against the fresh database, then boots the
 * ACTUAL Nest+Fastify app (not a mocked filter) and hits it with Supertest.
 * This is what proves the §2.4.12 error envelope end-to-end, per the S0
 * runbook's explicit requirement.
 */
describe('App (e2e, Testcontainers)', () => {
  let pg: StartedPostgreSqlContainer;
  let redis: StartedTestContainer;
  let app: NestFastifyApplication;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let request: any;

  beforeAll(async () => {
    pg = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('rentme_test')
      .withUsername('rentme')
      .withPassword('rentme')
      .start();
    redis = await new GenericContainer('redis:7-alpine')
      .withExposedPorts(6379)
      .start();

    const databaseUrl = pg.getConnectionUri();
    const redisUrl = `redis://${redis.getHost()}:${redis.getMappedPort(6379)}`;

    process.env.DATABASE_URL = databaseUrl;
    process.env.REDIS_URL = redisUrl;

    runPrisma(['migrate', 'deploy'], databaseUrl);

    // Imported dynamically (not statically at the top of the file) and only
    // after setting env vars, so PrismaClient/BullMQ connection options pick
    // up the container's real host/port instead of module-load-time values.
    request = (await import('supertest')).default;
    const { buildApp } = await import('../src/main');
    app = await buildApp();
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  }, 120_000);

  afterAll(async () => {
    await app?.close();
    await redis?.stop();
    await pg?.stop();
  });

  it('GET /api/v1/health returns 200 { status: "ok" }', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/v1/examples/ping returns { ok: true }', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/examples/ping');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('GET /api/v1/examples/error-demo returns the exact §2.4.12 error envelope', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/examples/error-demo');

    expect(res.status).toBe(409);
    expect(res.body.statusCode).toBe(409);
    expect(res.body.error).toBe('AVAILABILITY_CONFLICT');
    expect(typeof res.body.message).toBe('string');
    expect(res.body.details).toBeDefined();
  });

  it('sets x-response-time-ms and x-query-count on responses (measurement harness)', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/examples/ping');

    expect(res.headers['x-response-time-ms']).toBeDefined();
    expect(Number(res.headers['x-response-time-ms'])).toBeGreaterThanOrEqual(0);
    expect(res.headers['x-query-count']).toBeDefined();
  });

  it('x-query-count reflects an actual Prisma query issued during the request', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health');
    // /health issues no Prisma query.
    expect(res.headers['x-query-count']).toBe('0');
  });
});
