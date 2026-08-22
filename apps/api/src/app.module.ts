import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MeasurementInterceptor } from './common/interceptors/measurement.interceptor';
import { PrismaModule } from './infra/prisma/prisma.module';
import { QueueModule } from './infra/queue/queue.module';
import { ExamplesModule } from './modules/examples/examples.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [PrismaModule, QueueModule, HealthModule, ExamplesModule],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: MeasurementInterceptor,
    },
  ],
})
export class AppModule {}
