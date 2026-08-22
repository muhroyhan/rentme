// Shared shape for the global error contract (§2.4.12, REQ-ERR-01/02, KLR-M).
// Every error response from the API — HttpException subtypes and unhandled
// errors alike — is normalized to exactly this shape by AllExceptionsFilter.
export interface ErrorEnvelope {
  statusCode: number;
  /** SCREAMING_SNAKE_CASE machine-readable error code. */
  error: string;
  message: string;
  details?: Record<string, unknown>;
}
