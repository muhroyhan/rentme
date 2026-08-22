-- Hand-authored down-migration for 20260822120000_s1_identitas_akun.
-- Prisma does not generate these; the CI job "api-migration-reversibility"
-- applies every down.sql newest-first and then asserts the schema is empty
-- again, so this file is executable proof rather than documentation (§5.4.2).
--
-- Dropped children-first: every FK here points at `users`, and Postgres will
-- refuse to drop a table another still references.

DROP INDEX IF EXISTS "user_bank_infos_one_primary_per_user";
DROP INDEX IF EXISTS "user_addresses_one_primary_per_user";

DROP TABLE IF EXISTS "phone_otp_codes";
DROP TABLE IF EXISTS "password_reset_tokens";
DROP TABLE IF EXISTS "email_verification_tokens";
DROP TABLE IF EXISTS "refresh_tokens";
DROP TABLE IF EXISTS "user_bank_infos";
DROP TABLE IF EXISTS "user_addresses";
DROP TABLE IF EXISTS "user_auth_providers";
DROP TABLE IF EXISTS "districts";
DROP TABLE IF EXISTS "cities";
DROP TABLE IF EXISTS "users";

DROP TYPE IF EXISTS "AuthProvider";
DROP TYPE IF EXISTS "IdentityStatus";

-- The citext extension is deliberately NOT dropped: extensions are
-- database-wide, and a later migration (or another schema in the same
-- database) may already depend on it. Reverting this migration must undo this
-- migration's tables, not remove a capability from the whole database.
