-- Hand-authored down-migration for 20260822000000_init.
-- Prisma does not generate down migrations; this file exists so the
-- forward+down migration proof (test/migration-down.int-spec.ts) can prove
-- a full down-migration actually returns the schema to empty.
DROP TABLE IF EXISTS "system_heartbeats";
