import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { runPrisma } from './utils/run-prisma';

/**
 * Proves the S0 done-criterion "migrasi mundur terbukti": applies every
 * migration forward from an empty Testcontainers Postgres via
 * `prisma migrate deploy`, then applies each migration's hand-authored
 * down.sql in reverse order, then asserts (via information_schema.tables)
 * that no application table remains — i.e. the down-migration truly
 * reverses everything migrate deploy added.
 */
describe('Migrations forward + down (Testcontainers)', () => {
  let pg: StartedPostgreSqlContainer;
  let client: Client;

  beforeAll(async () => {
    pg = await new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('rentme_migration_test')
      .withUsername('rentme')
      .withPassword('rentme')
      .start();
    client = new Client({ connectionString: pg.getConnectionUri() });
    await client.connect();
  }, 120_000);

  afterAll(async () => {
    await client?.end();
    await pg?.stop();
  });

  it('migrates forward from empty, then down, leaving no application tables', async () => {
    const databaseUrl = pg.getConnectionUri();

    // 1) Forward: apply every migration via the real Prisma CLI.
    runPrisma(['migrate', 'deploy'], databaseUrl);

    const afterUp = await tableNames(client);
    expect(afterUp).toContain('system_heartbeats');

    // 2) Down: apply each migration's hand-authored down.sql, in REVERSE
    // chronological order (Prisma doesn't do this for you).
    const migrationsDir = join(__dirname, '..', 'prisma', 'migrations');
    const migrationDirs = readdirSync(migrationsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
      .reverse();

    expect(migrationDirs.length).toBeGreaterThan(0);

    for (const dir of migrationDirs) {
      const downSqlPath = join(migrationsDir, dir, 'down.sql');
      const downSql = readFileSync(downSqlPath, 'utf-8');
      await client.query(downSql);
    }

    // Also drop Prisma's own migration bookkeeping table so "empty" really
    // means empty, matching the state before `prisma migrate deploy` ever
    // ran on a fresh database.
    await client.query('DROP TABLE IF EXISTS "_prisma_migrations";');

    const afterDown = await tableNames(client);
    expect(afterDown).toEqual([]);
  }, 60_000);
});

async function tableNames(client: Client): Promise<string[]> {
  const result = await client.query<{ table_name: string }>(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
  );
  return result.rows.map((row) => row.table_name);
}
