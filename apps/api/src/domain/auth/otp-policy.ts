/**
 * Phone OTP rules (REQ-AUTH-03, §2.2.1 `phone_otp_codes`).
 *
 * Pure. The stub OtpProvider (§2.1.6) and any real SMS provider that replaces
 * it both sit *below* these rules — swapping the adapter must not change how
 * many attempts are allowed or how long a code lives, so none of that lives in
 * the adapter.
 */

import { isExpired } from './token-policy';

/** 6 digits (verify-phone-otp.html renders exactly six boxes). */
export const OTP_LENGTH = 6;

/** 5 minutes (§2.2.1). */
export const OTP_TTL_MS = 5 * 60 * 1000;

/** Max 5 attempts against one code before it is burned (§2.2.1). */
export const OTP_MAX_ATTEMPTS = 5;

/** 60s resend cooldown — the countdown shown on verify-phone-otp.html. */
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

export interface OtpState {
  expiresAt: Date;
  consumedAt: Date | null;
  attemptCount: number;
}

export type OtpVerdict =
  | 'valid'
  | 'expired'
  | 'alreadyUsed'
  /** Attempts exhausted — the code is dead even if the digits are right. */
  | 'tooManyAttempts';

/**
 * TC-TOK-08. Checks everything *except* whether the digits match; the caller
 * compares hashes, because comparing secrets is I/O-adjacent and belongs
 * outside the pure layer.
 *
 * Attempt exhaustion is checked before expiry so that burning through five
 * guesses cannot be laundered into a softer "expired" answer by waiting.
 */
export function checkOtp(state: OtpState, now: Date): OtpVerdict {
  if (state.consumedAt !== null) return 'alreadyUsed';
  if (state.attemptCount >= OTP_MAX_ATTEMPTS) return 'tooManyAttempts';
  if (isExpired(state.expiresAt, now)) return 'expired';
  return 'valid';
}

/**
 * Whether a resend is allowed yet. `lastSentAt` null means nothing was ever
 * sent, so the first send is always allowed.
 */
export function canResend(lastSentAt: Date | null, now: Date): boolean {
  if (lastSentAt === null) return true;
  return now.getTime() - lastSentAt.getTime() >= OTP_RESEND_COOLDOWN_MS;
}

/** Seconds the UI should still count down before enabling "Kirim ulang kode". */
export function resendCooldownRemainingMs(lastSentAt: Date | null, now: Date): number {
  if (lastSentAt === null) return 0;
  const remaining = OTP_RESEND_COOLDOWN_MS - (now.getTime() - lastSentAt.getTime());
  return remaining > 0 ? remaining : 0;
}
