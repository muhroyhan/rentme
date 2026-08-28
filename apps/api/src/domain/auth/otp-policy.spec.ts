import {
  OTP_LENGTH,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_MS,
  OTP_TTL_MS,
  canResend,
  checkOtp,
  resendCooldownRemainingMs,
} from './otp-policy';

const T0 = new Date('2026-08-22T10:00:00.000Z');
const at = (offsetMs: number) => new Date(T0.getTime() + offsetMs);

describe('otp-policy constants (§2.2.1, REQ-AUTH-03)', () => {
  it('matches what verify-phone-otp.html shows the user', () => {
    expect(OTP_LENGTH).toBe(6);
    expect(OTP_TTL_MS).toBe(5 * 60 * 1000);
    expect(OTP_MAX_ATTEMPTS).toBe(5);
    expect(OTP_RESEND_COOLDOWN_MS).toBe(60 * 1000);
  });
});

describe('checkOtp (TC-TOK-08)', () => {
  const fresh = { expiresAt: at(OTP_TTL_MS), consumedAt: null, attemptCount: 0 };

  it('accepts a fresh code inside its window', () => {
    expect(checkOtp(fresh, at(60_000))).toBe('valid');
  });

  it('TC-TOK-08: rejects a code older than 5 minutes', () => {
    expect(checkOtp(fresh, at(OTP_TTL_MS + 1))).toBe('expired');
  });

  it('rejects at exactly 5 minutes — the boundary rounds to spent', () => {
    expect(checkOtp(fresh, at(OTP_TTL_MS))).toBe('expired');
  });

  it('rejects a code that was already consumed', () => {
    expect(checkOtp({ ...fresh, consumedAt: at(1000) }, at(2000))).toBe('alreadyUsed');
  });

  it('burns the code once attempts are exhausted', () => {
    expect(checkOtp({ ...fresh, attemptCount: OTP_MAX_ATTEMPTS }, at(1000))).toBe(
      'tooManyAttempts',
    );
  });

  it('still allows the final permitted attempt', () => {
    expect(checkOtp({ ...fresh, attemptCount: OTP_MAX_ATTEMPTS - 1 }, at(1000))).toBe('valid');
  });

  it('reports exhaustion ahead of expiry, so waiting cannot soften the answer', () => {
    expect(checkOtp({ ...fresh, attemptCount: OTP_MAX_ATTEMPTS }, at(OTP_TTL_MS + 5000))).toBe(
      'tooManyAttempts',
    );
  });
});

describe('resend cooldown', () => {
  it('allows the very first send', () => {
    expect(canResend(null, T0)).toBe(true);
    expect(resendCooldownRemainingMs(null, T0)).toBe(0);
  });

  it('blocks a resend inside the 60s window and reports the remainder', () => {
    expect(canResend(T0, at(13_000))).toBe(false);
    expect(resendCooldownRemainingMs(T0, at(13_000))).toBe(47_000);
  });

  it('allows a resend exactly at 60s', () => {
    expect(canResend(T0, at(60_000))).toBe(true);
    expect(resendCooldownRemainingMs(T0, at(60_000))).toBe(0);
  });

  it('never reports a negative remainder', () => {
    expect(resendCooldownRemainingMs(T0, at(600_000))).toBe(0);
  });
});
