import { Injectable, Logger } from '@nestjs/common';
import { OTP_LENGTH, OTP_TTL_MS } from '../../../domain/auth/otp-policy';
import { generateOtpCode } from '../../../common/crypto/secret-token';
import type { OtpProvider } from '../ports/otp-provider.port';

/**
 * Stub OTP provider (§2.1.6, KLR-J). No SMS is sent; the code is surfaced in
 * the API response as `demo_code` and shown on the page, which
 * verify-phone-otp.html states plainly rather than pretending an SMS went out.
 *
 * Note what this stub does *not* do: it does not verify. Expiry, attempt
 * limits, and single-use are enforced above it by `domain/auth/otp-policy` +
 * the auth service against `phone_otp_codes`. Swapping in a real provider
 * therefore changes only how the code is delivered — none of the rules move,
 * and `demo_code` simply stops being returned.
 */
@Injectable()
export class StubOtpProvider implements OtpProvider {
  private readonly logger = new Logger(StubOtpProvider.name);

  async generate(phoneNumber: string): Promise<{ code: string; expiresAt: Date }> {
    const code = generateOtpCode(OTP_LENGTH);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);
    // Logged rather than sent — this is the honest demo affordance, and it is
    // the only "delivery" this adapter performs.
    this.logger.log(`[demo] OTP for ${phoneNumber}: ${code}`);
    return { code, expiresAt };
  }

  /**
   * Always false: verification is decided against the stored hash by the auth
   * service, never by the delivery adapter. Returning true here would let a
   * swapped-in adapter grant verification on its own.
   */
  async verify(): Promise<boolean> {
    return false;
  }
}
