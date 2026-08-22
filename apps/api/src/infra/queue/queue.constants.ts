// Queue name constants live in their own file (not in queue.module.ts or
// heartbeat.processor.ts) specifically to avoid a circular import between
// the module that registers the queue and the processor that consumes it —
// both import from here instead of from each other.
export const SCHEDULED_JOBS_QUEUE = 'scheduled-jobs';
export const HEARTBEAT_JOB_NAME = 'heartbeat';
