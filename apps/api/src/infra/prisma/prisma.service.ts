import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { requestMeasurementStorage } from '../../common/request-context';

/**
 * Nest-managed PrismaClient. Also increments the current request's
 * query-count store (if any) on every query, which is what powers the
 * `x-query-count` response header — needed later for N+1 detection gates.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [{ emit: 'event', level: 'query' }],
    });
  }

  async onModuleInit(): Promise<void> {
    // Cast is required: Prisma's event typings for the 'query' log level
    // aren't picked up automatically from the constructor-time `log` option.
    (this as unknown as { $on: (event: 'query', cb: () => void) => void }).$on('query', () => {
      const store = requestMeasurementStorage.getStore();
      if (store) {
        store.queryCount += 1;
      }
    });

    await this.$connect();
    this.logger.log('Prisma connected');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
