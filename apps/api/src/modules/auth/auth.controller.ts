import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/auth/public.decorator';
import { isDemoMode } from '../../config/auth.config';
import { AuthService } from './auth.service';
import {
  ForgotPasswordDto,
  LoginDto,
  OtpRequestDto,
  OtpRequestResponse,
  OtpVerifyDto,
  RefreshDto,
  RegisterDto,
  RegisterResponse,
  ResetPasswordDto,
  TokenPairResponse,
  VerifyEmailDto,
} from './dto/auth.dto';

/**
 * §2.4.1. Every route here is `@Public()` by necessity — these are the
 * endpoints a caller uses precisely because they have no session yet — so each
 * one instead carries an explicit rate limit (TC-SEC-10). No business rule
 * lives in this class; it maps HTTP to AuthService and nothing else (§9.1).
 */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  // Tighter than the global default: registration is the one non-enumeration
  // exception (explicit 409 on a taken email), so the rate limit is what stops
  // that 409 from becoming a bulk address-checking oracle.
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  @ApiOperation({ summary: 'Registrasi akun baru (REQ-AUTH-01)' })
  async register(@Body() dto: RegisterDto): Promise<RegisterResponse> {
    const { userId, emailToken } = await this.authService.register(dto);
    return {
      user_id: String(userId),
      // Demo affordance only, and an honest one: there is no email adapter
      // until S2b, so the link is handed back instead of silently going
      // nowhere. MUST be removed when S2b lands.
      ...(isDemoMode() ? { email_verification_token: emailToken } : {}),
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login (REQ-AUTH-06)' })
  async login(@Body() dto: LoginDto): Promise<TokenPairResponse> {
    return this.authService.login(dto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotasi refresh token (REQ-AUTH-08)' })
  async refresh(@Body() dto: RefreshDto): Promise<TokenPairResponse> {
    return this.authService.refresh(dto.refresh_token);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Keluar — mencabut seluruh family refresh token' })
  async logout(@Body() dto: RefreshDto): Promise<void> {
    await this.authService.logout(dto.refresh_token);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('otp/request')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Kirim OTP telepon (REQ-AUTH-03)' })
  async requestOtp(@Body() dto: OtpRequestDto): Promise<OtpRequestResponse> {
    const { expiresAt, demoCode } = await this.authService.requestOtp(dto);
    return {
      expires_at: expiresAt.toISOString(),
      ...(demoCode ? { demo_code: demoCode } : {}),
    };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('otp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verifikasi OTP telepon (REQ-AUTH-03)' })
  async verifyOtp(@Body() dto: OtpVerifyDto): Promise<{ verified: boolean }> {
    await this.authService.verifyOtp(dto);
    return { verified: true };
  }

  @Public()
  @Post('email/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verifikasi email lewat token (REQ-AUTH-04)' })
  async verifyEmail(@Body() dto: VerifyEmailDto): Promise<{ verified: boolean }> {
    await this.authService.verifyEmail(dto.token);
    return { verified: true };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('email/resend')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Kirim ulang tautan verifikasi email' })
  async resendEmailVerification(
    @Body() dto: ForgotPasswordDto,
  ): Promise<{ email_verification_token?: string }> {
    const token = await this.authService.resendEmailVerification(dto.email);
    // Always 202, never revealing whether the address exists or is already
    // verified — same rule as forgot-password below.
    return isDemoMode() && token ? { email_verification_token: token } : {};
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('password/forgot')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Minta tautan reset password (REQ-AUTH-05)' })
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<{ reset_token?: string }> {
    const token = await this.authService.forgotPassword(dto);
    // 202 whether or not the account exists (TC-SEC-09). The demo token is
    // returned only when one was actually issued.
    return isDemoMode() && token ? { reset_token: token } : {};
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password memakai token (REQ-AUTH-05)' })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<{ reset: boolean }> {
    await this.authService.resetPassword(dto);
    return { reset: true };
  }
}
