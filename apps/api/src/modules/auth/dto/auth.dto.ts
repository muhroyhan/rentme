import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Length, Matches, MinLength } from 'class-validator';
import { PASSWORD_MIN_LENGTH } from '../../../domain/auth/credential-policy';
import { OTP_LENGTH } from '../../../domain/auth/otp-policy';

export class RegisterDto {
  @ApiProperty({ example: 'budi.santoso88@gmail.com' })
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email!: string;

  @ApiProperty({ minLength: PASSWORD_MIN_LENGTH })
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, { message: `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter.` })
  password!: string;

  @ApiProperty({ example: 'Budi Santoso' })
  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi.' })
  @Length(1, 255)
  full_name!: string;

  @ApiProperty({ example: '081234567890' })
  @IsString()
  @Matches(/^\+?[\d\s-]{9,20}$/, { message: 'Format nomor telepon tidak valid.' })
  phone_number!: string;
}

export class LoginDto {
  @ApiProperty()
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class RefreshDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  refresh_token!: string;
}

export class OtpRequestDto {
  @ApiProperty({ example: '081234567890' })
  @IsString()
  @Matches(/^\+?[\d\s-]{9,20}$/, { message: 'Format nomor telepon tidak valid.' })
  phone_number!: string;
}

export class OtpVerifyDto extends OtpRequestDto {
  @ApiProperty({ example: '482915' })
  @IsString()
  @Length(OTP_LENGTH, OTP_LENGTH, { message: `Kode OTP harus ${OTP_LENGTH} digit.` })
  otp_code!: string;
}

export class VerifyEmailDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  token!: string;
}

export class ForgotPasswordDto {
  @ApiProperty()
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email!: string;
}

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  token!: string;

  @ApiProperty({ minLength: PASSWORD_MIN_LENGTH })
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, { message: `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter.` })
  new_password!: string;
}

// --- Responses -------------------------------------------------------------

export class RegisterResponse {
  @ApiProperty({ example: '1' })
  user_id!: string;

  @ApiPropertyOptional({
    description:
      'Demo mode only (§7.2.4): the email verification token, shown in the UI because no email adapter exists until S2b. Must stop being returned when S2b lands.',
  })
  email_verification_token?: string;
}

export class TokenPairResponse {
  @ApiProperty()
  access_token!: string;

  @ApiProperty()
  refresh_token!: string;

  @ApiProperty({ example: 900 })
  expires_in!: number;
}

export class OtpRequestResponse {
  @ApiProperty()
  expires_at!: string;

  @ApiPropertyOptional({ description: 'Demo mode only — the code, since no SMS is sent (§2.4.1).' })
  demo_code?: string;
}
