// §2.4.12 — the one error shape every apps/api response uses.
// Hand-written (not generated) because it's infrastructure, not a route.
export interface ApiErrorEnvelope {
  statusCode: number;
  error: string;
  message: string;
  details?: Record<string, unknown>;
}
