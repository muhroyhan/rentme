/**
 * Token lifecycle rules (§2.2.1 "Tabel token autentikasi", §3.3 security gate).
 *
 * Pure: no clock, no database, no crypto. Every function takes `now` as an
 * argument so the S1 token tests (TC-TOK-01/02/04/06) can exercise day-6 vs.
 * day-8 and 2h vs. 2h01m without waiting or mocking a global clock.
 *
 * These are the rules the application service asks; it never re-derives an
 * expiry comparison inline. Same rule, one place — so the scheduled cleanup
 * job and the HTTP path can never disagree about what "expired" means.
 */

/** REQ-AUTH-04 — email verification link is valid for 7 days. */
export const EMAIL_VERIFICATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** REQ-AUTH-05 — password reset link is valid for 2 hours. */
export const PASSWORD_RESET_TTL_MS = 2 * 60 * 60 * 1000;

/** Refresh token lifetime. Rotation issues a fresh 30-day token each time. */
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/** Access token lifetime — short, because revocation happens at refresh time. */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

export function expiresAtFrom(now: Date, ttlMs: number): Date {
  return new Date(now.getTime() + ttlMs);
}

/**
 * A token is expired once `now` has *reached* `expiresAt`. Boundary is
 * deliberately inclusive: a token whose instant has arrived is already spent,
 * which is the safe direction to round.
 */
export function isExpired(expiresAt: Date, now: Date): boolean {
  return now.getTime() >= expiresAt.getTime();
}

/** Shape of a single-use token row (email verification, password reset). */
export interface SingleUseTokenState {
  expiresAt: Date;
  usedAt: Date | null;
}

export type SingleUseTokenVerdict = 'valid' | 'expired' | 'alreadyUsed';

/**
 * TC-TOK-01/02/03/04/05. `alreadyUsed` outranks `expired`: a token that was
 * consumed is finished regardless of the clock, and reporting it as merely
 * expired would invite a "request a fresh one" retry loop against a token that
 * already did its job.
 */
export function checkSingleUseToken(
  token: SingleUseTokenState,
  now: Date,
): SingleUseTokenVerdict {
  if (token.usedAt !== null) return 'alreadyUsed';
  if (isExpired(token.expiresAt, now)) return 'expired';
  return 'valid';
}

/** Shape of a refresh token row, as far as the rules care. */
export interface RefreshTokenState {
  expiresAt: Date;
  rotatedAt: Date | null;
  revokedAt: Date | null;
}

export type RefreshTokenVerdict =
  | 'valid'
  /** Presented after it was rotated away -> replay (TC-TOK-06). */
  | 'replayed'
  | 'revoked'
  | 'expired';

/**
 * TC-TOK-06. `replayed` is reported ahead of `expired` because the caller must
 * revoke the entire family on replay, and an attacker holding a stolen token
 * would otherwise only need to wait out the expiry to downgrade the response
 * from "revoke everything" to a plain "expired".
 */
export function checkRefreshToken(token: RefreshTokenState, now: Date): RefreshTokenVerdict {
  if (token.rotatedAt !== null) return 'replayed';
  if (token.revokedAt !== null) return 'revoked';
  if (isExpired(token.expiresAt, now)) return 'expired';
  return 'valid';
}
