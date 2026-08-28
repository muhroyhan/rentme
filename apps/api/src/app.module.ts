import { Module } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { JwtAuthGuard } from './common/auth/jwt-auth.guard';
import { MeasurementInterceptor } from './common/interceptors/measurement.interceptor';
import { PrismaModule } from './infra/prisma/prisma.module';
import { QueueModule } from './infra/queue/queue.module';
import { AuthModule } from './modules/auth/auth.module';
import { ExamplesModule } from './modules/examples/examples.module';
import { HealthModule } from './modules/health/health.module';
import { RegionsModule } from './modules/regions/regions.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', limit: 100, ttl: 60_000 }],
      /**
       * TC-SEC-10 must be able to prove the limiter actually bites, which means
       * the rest of the integration suite has to be able to run without
       * tripping it. Overriding the guard in the test module does not work —
       * APP_GUARD-bound guards are not replaced by `overrideGuard` — so the
       * bypass is expressed here and is gated on NODE_ENV=test, so it cannot be
       * switched on in a deployed environment by setting one loose flag.
       */
      skipIf: () => process.env.NODE_ENV === 'test' && process.env.THROTTLE_IN_TEST !== 'true',
    }),
    PrismaModule,
    QueueModule,
    HealthModule,
    ExamplesModule,
    AuthModule,
    UsersModule,
    RegionsModule,
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: MeasurementInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      // Authentication is the default; `@Public()` is the documented exception
      // (see public.decorator.ts). A new route with no decorator is protected,
      // and TC-SEC-14 fails the build if a route is neither.
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
