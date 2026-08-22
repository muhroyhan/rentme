import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/**
 * Opaque secret tokens for refresh / email verification / password reset, and
 * the numeric OTP code.
 *
 * The plaintext leaves the process exactly once (in the response or the email
 * link); only the SHA-256 hash is ever persisted, which is what TC-TOK-07
 * checks by dumping the tables and finding no usable token.
 */

/** 256 bits of CSPRNG output, URL-safe so it can ride in a link unescaped. */
export function generateSecretToken(): string {
  return randomBytes(32).toString('base64url');
}

/**
 * SHA-256, not Argon2id: these are random 256-bit machine-generated values,
 * so there is no dictionary to run and a slow hash would only add latency to
 * every single refresh (§2.2.1).
 */
export function hashSecretToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** A zero-padded numeric OTP drawn from a CSPRNG, never Math.random. */
export function generateOtpCode(length: number): string {
  const max = 10 ** length;
  return String(randomInt(0, max)).padStart(length, '0');
}

/**
 * Constant-time comparison of two hashes. Both are hex digests of the same
 * length, so a length mismatch means "not equal" without leaking anything.
 */
export function secretsMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
