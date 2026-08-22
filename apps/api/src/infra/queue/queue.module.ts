import { BullModule, InjectQueue } from '@nestjs/bullmq';
import { Logger, Module, OnModuleInit } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { PrismaModule } from '../prisma/prisma.module';
import { HeartbeatProcessor } from '../../jobs/heartbeat.processor';
import { HEARTBEAT_JOB_NAME, SCHEDULED_JOBS_QUEUE } from './queue.constants';

@Module({
  imports: [
    PrismaModule,
    BullModule.forRoot({
      connection: {
        // ioredis accepts a connection string via `path`/lazy parsing isn't
        // built in for `url` on all versions — pass parsed options instead.
        ...parseRedisUrl(process.env.REDIS_URL ?? 'redis://localhost:6379'),
      },
    }),
    BullModule.registerQueue({ name: SCHEDULED_JOBS_QUEUE }),
  ],
  providers: [HeartbeatProcessor],
})
export class QueueModule implements OnModuleInit {
  private readonly logger = new Logger(QueueModule.name);

  constructor(@InjectQueue(SCHEDULED_JOBS_QUEUE) private readonly queue: Queue) {}

  async onModuleInit(): Promise<void> {
    // Registers a repeatable job at bootstrap (§2.1.5) — proves the
    // scheduler mechanism, not a real business job yet (S0 scope).
    await this.queue.add(
      HEARTBEAT_JOB_NAME,
      {},
      {
        repeat: { every: 60_000 },
        jobId: HEARTBEAT_JOB_NAME,
        removeOnComplete: 100,
        removeOnFail: 100,
      },
    );
    this.logger.log('Registered repeatable heartbeat job (every 60s)');
  }
}

function parseRedisUrl(url: string): { host: string; port: number; password?: string } {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    ...(parsed.password ? { password: parsed.password } : {}),
  };
}
