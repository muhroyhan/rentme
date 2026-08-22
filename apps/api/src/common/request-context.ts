import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestMeasurementStore {
  queryCount: number;
}

/**
 * Per-request measurement store, used by MeasurementInterceptor (sets it up)
 * and PrismaService (increments queryCount on every query event). This is
 * what lets `x-query-count` reflect only the queries issued while handling
 * THIS request, even though PrismaClient is a process-wide singleton.
 */
export const requestMeasurementStorage = new AsyncLocalStorage<RequestMeasurementStore>();
