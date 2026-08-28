import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PasswordHasherService } from '../../common/crypto/password-hasher.service';
import { getJwtSecret } from '../../config/auth.config';
import { StubOtpProvider } from '../../infra/adapters/otp/stub-otp.provider';
import { OTP_PROVIDER } from '../../infra/adapters/ports/tokens';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [
    // registerAsync, not register: `register({ secret: process.env.JWT_SECRET })`
    // reads the env var when this module is *imported*, which lets the signer
    // and the verifier capture different values and makes every freshly issued
    // token verify as invalid. The factory runs at instantiation instead.
    JwtModule.registerAsync({
      useFactory: () => ({ secret: getJwtSecret() }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordHasherService,
    // Swappable per §2.1.6: only this binding changes when a real SMS provider
    // arrives — no rule above the adapter moves.
    { provide: OTP_PROVIDER, useClass: StubOtpProvider },
  ],
  exports: [JwtModule, PasswordHasherService],
})
export class AuthModule {}
