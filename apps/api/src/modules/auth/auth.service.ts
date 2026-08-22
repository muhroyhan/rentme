import { HttpStatus, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PasswordHasherService } from '../../common/crypto/password-hasher.service';
import {
  generateSecretToken,
  hashSecretToken,
} from '../../common/crypto/secret-token';
import { DomainException } from '../../common/filters/domain-exception';
import { isDemoMode } from '../../config/auth.config';
import {
  checkLoginPreconditions,
  normalizeEmail,
  normalizePhoneNumber,
} from '../../domain/auth/credential-policy';
import {
  OTP_LENGTH,
  canResend,
  checkOtp,
  resendCooldownRemainingMs,
} from '../../domain/auth/otp-policy';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  EMAIL_VERIFICATION_TTL_MS,
  PASSWORD_RESET_TTL_MS,
  REFRESH_TOKEN_TTL_MS,
  checkRefreshToken,
  checkSingleUseToken,
  expiresAtFrom,
} from '../../domain/auth/token-policy';
import { PrismaService } from '../../infra/prisma/prisma.service';
import { OTP_PROVIDER } from '../../infra/adapters/ports/tokens';
import type { OtpProvider } from '../../infra/adapters/ports/otp-provider.port';
import type {
  ForgotPasswordDto,
  LoginDto,
  OtpRequestDto,
  OtpVerifyDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto';

/**
 * Identical response for every failed login, built once. Two call sites return
 * it (no such account, wrong password) and TC-SEC-09 compares them byte for
 * byte — so it must not be two similar-looking literals.
 */
function invalidCredentials(): UnauthorizedException {
  return new UnauthorizedException('Email atau kata sandi salah.');
}

export interface IssuedTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly hasher: PasswordHasherService,
    @Inject(OTP_PROVIDER) private readonly otpProvider: OtpProvider,
  ) {}

  // --- Registration --------------------------------------------------------

  /**
   * REQ-AUTH-01/07. Duplicate email or phone is an explicit **409** — not a
   * vague success. That is a deliberate, documented departure from a blanket
   * non-enumeration rule: §2.4.12, KLR-M and register.html all specify it
   * (Toast "Email sudah terdaftar" + a "Masuk di sini?" link), and TC-SEC-09
   * was narrowed to login/forgot-password to match (§4.6). Registration is
   * protected by rate limiting instead.
   */
  async register(dto: RegisterDto): Promise<{ userId: bigint; emailToken: string }> {
    const email = normalizeEmail(dto.email);
    const phoneNumber = normalizePhoneNumber(dto.phone_number);

    const [emailTaken, phoneTaken] = await Promise.all([
      this.prisma.user.findUnique({ where: { email }, select: { id: true } }),
      this.prisma.user.findUnique({ where: { phoneNumber }, select: { id: true } }),
    ]);

    if (emailTaken) {
      throw new DomainException(
        'EMAIL_ALREADY_REGISTERED',
        'Email sudah terdaftar.',
        HttpStatus.CONFLICT,
      );
    }
    if (phoneTaken) {
      // TC-TOK-09 — same 409 treatment as email (§2.4.12).
      throw new DomainException(
        'PHONE_ALREADY_REGISTERED',
        'Nomor telepon sudah dipakai.',
        HttpStatus.CONFLICT,
      );
    }

    const passwordHash = await this.hasher.hash(dto.password);
    const token = generateSecretToken();
    const now = new Date();

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          phoneNumber,
          passwordHash,
          fullName: dto.full_name,
        },
        select: { id: true },
      });
      await tx.emailVerificationToken.create({
        data: {
          userId: created.id,
          tokenHash: hashSecretToken(token),
          expiresAt: expiresAtFrom(now, EMAIL_VERIFICATION_TTL_MS),
        },
      });
      return created;
    });

    return { userId: user.id, emailToken: token };
  }

  // --- Login / refresh / logout -------------------------------------------

  /** REQ-AUTH-06. See TC-SEC-09 for why both failure paths cost the same. */
  async login(dto: LoginDto): Promise<IssuedTokens> {
    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, passwordHash: true, isBanned: true },
    });

    const verdict = checkLoginPreconditions(user);
    if (verdict === 'invalidCredentials') {
      // Spend the same CPU a real verification would, so response time does
      // not reveal whether the account exists (TC-SEC-09).
      await this.hasher.burnEquivalentWork(dto.password);
      throw invalidCredentials();
    }
    if (verdict === 'banned') {
      throw new DomainException(
        'ACCOUNT_BANNED',
        'Akun ini diblokir. Hubungi dukungan rentme.',
        HttpStatus.FORBIDDEN,
      );
    }

    // `verdict === 'passwordCheckRequired'` implies a user with a password.
    const found = user as { id: bigint; email: string; passwordHash: string };
    const ok = await this.hasher.verify(found.passwordHash, dto.password);
    if (!ok) throw invalidCredentials();

    return this.issueTokens(found.id, found.email, randomUUID());
  }

  /**
   * REQ-AUTH-08 + TC-TOK-06. Rotation, with replay revoking the whole family:
   * a stolen token that is used after the legitimate holder already rotated
   * cannot be told apart from the legitimate holder using an old copy, so the
   * only safe response to either is to end every session in that lineage.
   */
  async refresh(rawToken: string): Promise<IssuedTokens> {
    const tokenHash = hashSecretToken(rawToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        familyId: true,
        expiresAt: true,
        rotatedAt: true,
        revokedAt: true,
        user: { select: { email: true, isBanned: true } },
      },
    });

    if (!stored) throw new UnauthorizedException('Sesi berakhir. Silakan masuk kembali.');

    const verdict = checkRefreshToken(stored, new Date());
    if (verdict === 'replayed') {
      await this.revokeFamily(stored.familyId);
      throw new UnauthorizedException('Sesi berakhir. Silakan masuk kembali.');
    }
    if (verdict !== 'valid') {
      throw new UnauthorizedException('Sesi berakhir. Silakan masuk kembali.');
    }
    if (stored.user.isBanned) {
      await this.revokeFamily(stored.familyId);
      throw new DomainException(
        'ACCOUNT_BANNED',
        'Akun ini diblokir. Hubungi dukungan rentme.',
        HttpStatus.FORBIDDEN,
      );
    }

    const issued = await this.issueTokens(stored.userId, stored.user.email, stored.familyId);
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { rotatedAt: new Date() },
    });
    return issued;
  }

  /** Revokes the whole family, so "Keluar" ends the lineage rather than one token. */
  async logout(rawToken: string): Promise<void> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashSecretToken(rawToken) },
      select: { familyId: true },
    });
    // Unknown token is not an error: logging out is idempotent, and reporting
    // "no such token" would confirm which tokens exist.
    if (stored) await this.revokeFamily(stored.familyId);
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(
    userId: bigint,
    email: string,
    familyId: string,
  ): Promise<IssuedTokens> {
    const accessToken = await this.jwt.signAsync(
      { sub: String(userId), email },
      { expiresIn: ACCESS_TOKEN_TTL_SECONDS },
    );
    const refreshToken = generateSecretToken();
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashSecretToken(refreshToken),
        familyId,
        expiresAt: expiresAtFrom(new Date(), REFRESH_TOKEN_TTL_MS),
      },
    });
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
    };
  }

  // --- Email verification --------------------------------------------------

  /** REQ-AUTH-04, TC-TOK-01/02/03. */
  async verifyEmail(rawToken: string): Promise<void> {
    const stored = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash: hashSecretToken(rawToken) },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });
    if (!stored) throw new UnauthorizedException('Tautan verifikasi tidak valid.');

    const verdict = checkSingleUseToken(stored, new Date());
    if (verdict === 'expired') {
      throw new UnauthorizedException('Tautan verifikasi sudah kedaluwarsa.');
    }
    if (verdict === 'alreadyUsed') {
      throw new UnauthorizedException('Tautan verifikasi sudah dipakai.');
    }

    await this.prisma.$transaction([
      this.prisma.emailVerificationToken.update({
        where: { id: stored.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: stored.userId },
        data: { emailVerifiedAt: new Date() },
      }),
    ]);
  }

  /** Re-issues a verification link for the "kirim ulang" state of /verifikasi-email. */
  async resendEmailVerification(email: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { email: normalizeEmail(email) },
      select: { id: true, emailVerifiedAt: true },
    });
    if (!user || user.emailVerifiedAt) return null;

    const token = generateSecretToken();
    await this.prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash: hashSecretToken(token),
        expiresAt: expiresAtFrom(new Date(), EMAIL_VERIFICATION_TTL_MS),
      },
    });
    return token;
  }

  // --- Password reset ------------------------------------------------------

  /**
   * REQ-AUTH-05 + TC-SEC-09. Always succeeds from the caller's point of view,
   * whether or not the address exists — the response is the same 202 either
   * way, so this endpoint cannot be used to test which emails have accounts.
   */
  async forgotPassword(dto: ForgotPasswordDto): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { email: normalizeEmail(dto.email) },
      select: { id: true },
    });
    if (!user) return null;

    const token = generateSecretToken();
    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashSecretToken(token),
        expiresAt: expiresAtFrom(new Date(), PASSWORD_RESET_TTL_MS),
      },
    });
    return token;
  }

  /**
   * TC-TOK-04/05. A successful reset also revokes every refresh token the user
   * holds (§2.2.1): whoever prompted the reset may still be holding a session,
   * and leaving those alive defeats the point of resetting.
   */
  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    const stored = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: hashSecretToken(dto.token) },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });
    if (!stored) throw new UnauthorizedException('Tautan reset tidak valid.');

    const verdict = checkSingleUseToken(stored, new Date());
    if (verdict === 'expired') {
      throw new UnauthorizedException('Tautan reset sudah kedaluwarsa.');
    }
    if (verdict === 'alreadyUsed') {
      throw new UnauthorizedException('Tautan reset sudah dipakai.');
    }

    const passwordHash = await this.hasher.hash(dto.new_password);
    await this.prisma.$transaction([
      this.prisma.passwordResetToken.update({
        where: { id: stored.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: stored.userId },
        data: { passwordHash },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  // --- Phone OTP -----------------------------------------------------------

  /**
   * REQ-AUTH-03. §2.4.1 defines this endpoint by phone number without a
   * logged-in session, so it is public; the honest consequence is that phone
   * ownership is not truly proven while the stub is in place, which
   * verify-phone-otp.html states outright (§7.2.4).
   */
  async requestOtp(dto: OtpRequestDto): Promise<{ expiresAt: Date; demoCode?: string }> {
    const phoneNumber = normalizePhoneNumber(dto.phone_number);
    const user = await this.prisma.user.findUnique({
      where: { phoneNumber },
      select: { id: true },
    });
    if (!user) {
      throw new DomainException(
        'PHONE_NOT_REGISTERED',
        'Nomor telepon belum terdaftar.',
        HttpStatus.NOT_FOUND,
      );
    }

    const last = await this.prisma.phoneOtpCode.findFirst({
      where: { userId: user.id, phoneNumber },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });

    const now = new Date();
    if (!canResend(last?.createdAt ?? null, now)) {
      throw new DomainException(
        'OTP_RESEND_COOLDOWN',
        'Tunggu sebentar sebelum meminta kode baru.',
        HttpStatus.TOO_MANY_REQUESTS,
        { retry_after_ms: resendCooldownRemainingMs(last?.createdAt ?? null, now) },
      );
    }

    const { code, expiresAt } = await this.otpProvider.generate(phoneNumber);
    await this.prisma.phoneOtpCode.create({
      data: {
        userId: user.id,
        phoneNumber,
        codeHash: hashSecretToken(code),
        expiresAt,
      },
    });

    return { expiresAt, ...(isDemoMode() ? { demoCode: code } : {}) };
  }

  /** TC-TOK-08 — wrong code, expired code, correct code. */
  async verifyOtp(dto: OtpVerifyDto): Promise<void> {
    const phoneNumber = normalizePhoneNumber(dto.phone_number);
    const stored = await this.prisma.phoneOtpCode.findFirst({
      where: { phoneNumber, consumedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        userId: true,
        codeHash: true,
        expiresAt: true,
        consumedAt: true,
        attemptCount: true,
      },
    });
    if (!stored) throw invalidOtp();

    const verdict = checkOtp(stored, new Date());
    if (verdict !== 'valid') {
      if (verdict === 'expired') {
        throw new DomainException(
          'OTP_EXPIRED',
          'Kode sudah kedaluwarsa. Minta kode baru.',
          HttpStatus.UNAUTHORIZED,
        );
      }
      throw invalidOtp();
    }

    if (hashSecretToken(dto.otp_code) !== stored.codeHash) {
      // Count the attempt: without this the 5-attempt ceiling never bites and
      // a 6-digit code is brute-forceable.
      await this.prisma.phoneOtpCode.update({
        where: { id: stored.id },
        data: { attemptCount: { increment: 1 } },
      });
      throw invalidOtp();
    }

    await this.prisma.$transaction([
      this.prisma.phoneOtpCode.update({
        where: { id: stored.id },
        data: { consumedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: stored.userId },
        data: { phoneVerifiedAt: new Date() },
      }),
    ]);
  }

  /** Length of a generated OTP, exposed so the demo UI can size its inputs. */
  readonly otpLength = OTP_LENGTH;

  /** Narrow helper so Prisma's error type stays out of the controller. */
  static isUniqueViolation(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
  }
}

function invalidOtp(): DomainException {
  return new DomainException(
    'OTP_INVALID',
    'Kode yang kamu masukkan tidak cocok atau sudah kedaluwarsa.',
    HttpStatus.UNAUTHORIZED,
  );
}
