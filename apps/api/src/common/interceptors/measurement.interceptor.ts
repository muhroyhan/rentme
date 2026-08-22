import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { defer, Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { requestMeasurementStorage } from '../request-context';

/**
 * Lightweight measurement harness (used starting S1, proven in S0):
 *  - `x-response-time-ms`: wall-clock time to handle the request.
 *  - `x-query-count`: number of Prisma queries issued while handling the
 *    request (see PrismaService), used later for N+1 detection gates.
 *
 * Chosen over an access log for both signals so they're inspectable per
 * response (curl -i) without grepping server logs, which is more useful in
 * a Testcontainers/Supertest assertion (C7) and during manual debugging.
 */
@Injectable()
export class MeasurementInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const start = process.hrtime.bigint();
    const reply = context.switchToHttp().getResponse<FastifyReply>();
    const store = { queryCount: 0 };

    return defer(() => requestMeasurementStorage.run(store, () => next.handle())).pipe(
      finalize(() => {
        const elapsedMs = Number(process.hrtime.bigint() - start) / 1_000_000;
        if (!reply.sent) {
          reply.header('x-response-time-ms', elapsedMs.toFixed(2));
          reply.header('x-query-count', String(store.queryCount));
        }
      }),
    );
  }
}
