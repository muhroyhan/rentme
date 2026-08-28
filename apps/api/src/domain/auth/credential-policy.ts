/**
 * Credential + account-state rules (REQ-AUTH-06, 08, 09; TC-SEC-09).
 *
 * Pure. The single most important rule here is the one that decides what a
 * failed login is allowed to reveal, and it is deliberately not a branch
 * sitting inside a controller: TC-SEC-09 requires that "no such email" and
 * "wrong password" be indistinguishable, and a rule that lives in one place
 * cannot drift apart in two.
 */

/** register.html says "Minimal 8 karakter". */
export const PASSWORD_MIN_LENGTH = 8;

export function isPasswordAcceptable(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH;
}

/**
 * Normalizes an email for storage/lookup. The column is CITEXT so the database
 * already compares case-insensitively; trimming here keeps a pasted address
 * with a trailing space from creating a second, near-identical account.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Normalizes an Indonesian phone number to E.164-ish `+62…` form so that
 * `0812…`, `62812…`, `+62 812-…` and `812…` cannot each occupy a separate row
 * and defeat the uniqueness REQ-AUTH-07 asks for.
 */
export function normalizePhoneNumber(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  const bare = digits.startsWith('+') ? digits.slice(1) : digits;
  if (bare.startsWith('62')) return `+${bare}`;
  if (bare.startsWith('0')) return `+62${bare.slice(1)}`;
  return `+62${bare}`;
}

export interface LoginCandidate {
  /** Null when the account is social-login only — it has no password to check. */
  passwordHash: string | null;
  isBanned: boolean;
}

export type LoginVerdict =
  /** Caller must still verify the password hash; this only clears the rest. */
  | 'passwordCheckRequired'
  /** No such account, or the account cannot hold a password login. */
  | 'invalidCredentials'
  | 'banned';

/**
 * REQ-AUTH-09 + TC-SEC-09. A missing account and an account without a password
 * both collapse to the same verdict, and the caller renders one identical
 * response for it — same status, same message, and (by running a dummy hash
 * verification) the same response time.
 */
export function checkLoginPreconditions(candidate: LoginCandidate | null): LoginVerdict {
  if (candidate === null) return 'invalidCredentials';
  if (candidate.passwordHash === null) return 'invalidCredentials';
  if (candidate.isBanned) return 'banned';
  return 'passwordCheckRequired';
}
