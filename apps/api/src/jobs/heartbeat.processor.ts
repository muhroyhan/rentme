import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { PrismaService } from '../infra/prisma/prisma.service';
import { SCHEDULED_JOBS_QUEUE } from '../infra/queue/queue.constants';

/**
 * Proves the chain BullMQ -> Nest DI -> Prisma -> Postgres is wired
 * end-to-end (S0), not just console.log. Writes one SystemHeartbeat row per
 * run. Real scheduled jobs (autoCancelOrders etc.) land in later sprints and
 * must be idempotent on CURRENT STATE, not an "already ran" flag — this
 * placeholder doesn't need that yet since it only ever appends a row.
 */
@Processor(SCHEDULED_JOBS_QUEUE)
export class HeartbeatProcessor extends WorkerHost {
  private readonly logger = new Logger(HeartbeatProcessor.name);

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job): Promise<void> {
    await this.prisma.systemHeartbeat.create({
      data: { source: `bullmq:${job.name}` },
    });
    this.logger.log(`Heartbeat recorded (job ${job.id})`);
  }
}
