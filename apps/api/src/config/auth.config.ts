/**
 * Auth configuration, read at call time rather than at module-import time.
 *
 * Read-at-call-time matters: `JwtModule.register({ secret: process.env.X })`
 * evaluates when the module is *imported*, which in tests and in any process
 * that loads config after the import graph means the signer and the verifier
 * can end up holding different secrets — every freshly issued token then reads
 * as invalid. `registerAsync` + these functions avoid that entirely.
 */

const DEV_JWT_SECRET = 'rentme-dev-only-insecure-secret';

function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Fails fast in production rather than falling back to a secret that is
 * committed to this repository — a default secret in a deployed environment is
 * the same as no authentication at all.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length > 0) return secret;
  if (isProduction()) {
    throw new Error('JWT_SECRET must be set in production — refusing to start with a default.');
  }
  return DEV_JWT_SECRET;
}

/**
 * Demo mode returns OTP codes and email/reset tokens in the API response so
 * the flows are explorable without an SMS or email provider (§7.2.4). It is
 * opt-out rather than opt-in only outside production; in production it is off
 * unless explicitly enabled, and enabling it there is a deliberate act.
 */
export function isDemoMode(): boolean {
  const flag = process.env.DEMO_MODE;
  if (flag !== undefined) return flag === 'true';
  return !isProduction();
}

/** Base URL used to build the links carried by verification / reset emails. */
export function getWebBaseUrl(): string {
  return process.env.WEB_BASE_URL ?? 'http://localhost:3000';
}
