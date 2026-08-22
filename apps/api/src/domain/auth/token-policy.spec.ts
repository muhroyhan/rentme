import {
  ACCESS_TOKEN_TTL_SECONDS,
  EMAIL_VERIFICATION_TTL_MS,
  PASSWORD_RESET_TTL_MS,
  REFRESH_TOKEN_TTL_MS,
  checkRefreshToken,
  checkSingleUseToken,
  expiresAtFrom,
  isExpired,
} from './token-policy';

const T0 = new Date('2026-08-22T10:00:00.000Z');
const days = (n: number) => n * 24 * 60 * 60 * 1000;
const at = (offsetMs: number) => new Date(T0.getTime() + offsetMs);

describe('token-policy TTLs (§2.2.1)', () => {
  it('encodes the TTLs the requirements name, not approximations', () => {
    expect(EMAIL_VERIFICATION_TTL_MS).toBe(days(7)); // REQ-AUTH-04
    expect(PASSWORD_RESET_TTL_MS).toBe(2 * 60 * 60 * 1000); // REQ-AUTH-05
    expect(REFRESH_TOKEN_TTL_MS).toBe(days(30));
    expect(ACCESS_TOKEN_TTL_SECONDS).toBe(15 * 60);
  });

  it('expiresAtFrom offsets from the supplied clock, not the wall clock', () => {
    expect(expiresAtFrom(T0, EMAIL_VERIFICATION_TTL_MS)).toEqual(at(days(7)));
  });

  it('treats the exact expiry instant as already expired', () => {
    const exp = at(1000);
    expect(isExpired(exp, at(999))).toBe(false);
    expect(isExpired(exp, at(1000))).toBe(true);
    expect(isExpired(exp, at(1001))).toBe(true);
  });
});

describe('checkSingleUseToken — email verification (TC-TOK-01/02/03)', () => {
  const emailToken = (usedAt: Date | null = null) => ({
    expiresAt: expiresAtFrom(T0, EMAIL_VERIFICATION_TTL_MS),
    usedAt,
  });

  it('TC-TOK-01: accepted on day 6', () => {
    expect(checkSingleUseToken(emailToken(), at(days(6)))).toBe('valid');
  });

  it('TC-TOK-02: rejected on day 8', () => {
    expect(checkSingleUseToken(emailToken(), at(days(8)))).toBe('expired');
  });

  it('TC-TOK-03: a second use is rejected even while still in date', () => {
    expect(checkSingleUseToken(emailToken(at(days(1))), at(days(2)))).toBe('alreadyUsed');
  });

  it('reports alreadyUsed ahead of expired, so a spent token never looks retryable', () => {
    expect(checkSingleUseToken(emailToken(at(days(1))), at(days(9)))).toBe('alreadyUsed');
  });
});

describe('checkSingleUseToken — password reset (TC-TOK-04/05)', () => {
  const resetToken = (usedAt: Date | null = null) => ({
    expiresAt: expiresAtFrom(T0, PASSWORD_RESET_TTL_MS),
    usedAt,
  });

  it('TC-TOK-04: rejected 2h01m after issue', () => {
    expect(checkSingleUseToken(resetToken(), at(2 * 60 * 60 * 1000 + 60_000))).toBe('expired');
  });

  it('accepted just inside the 2h window', () => {
    expect(checkSingleUseToken(resetToken(), at(2 * 60 * 60 * 1000 - 1))).toBe('valid');
  });

  it('TC-TOK-05: a second use is rejected', () => {
    expect(checkSingleUseToken(resetToken(at(60_000)), at(120_000))).toBe('alreadyUsed');
  });
});

describe('checkRefreshToken (TC-TOK-06)', () => {
  const base = {
    expiresAt: expiresAtFrom(T0, REFRESH_TOKEN_TTL_MS),
    rotatedAt: null,
    revokedAt: null,
  };

  it('accepts a fresh, unrotated token', () => {
    expect(checkRefreshToken(base, at(days(1)))).toBe('valid');
  });

  it('TC-TOK-06: a token presented after rotation is a replay', () => {
    expect(checkRefreshToken({ ...base, rotatedAt: at(days(1)) }, at(days(2)))).toBe('replayed');
  });

  it('reports replay even after expiry, so waiting cannot downgrade the response', () => {
    expect(checkRefreshToken({ ...base, rotatedAt: at(days(1)) }, at(days(40)))).toBe('replayed');
  });

  it('reports a revoked token as revoked', () => {
    expect(checkRefreshToken({ ...base, revokedAt: at(days(1)) }, at(days(2)))).toBe('revoked');
  });

  it('reports an expired token as expired', () => {
    expect(checkRefreshToken(base, at(days(31)))).toBe('expired');
  });
});
