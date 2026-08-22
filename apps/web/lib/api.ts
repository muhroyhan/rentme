import type { ApiErrorEnvelope } from '@rentme/contracts';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

export class ApiError extends Error {
  envelope: ApiErrorEnvelope;

  constructor(envelope: ApiErrorEnvelope) {
    super(envelope.message);
    this.name = 'ApiError';
    this.envelope = envelope;
  }
}

/**
 * FE<->BE tie-in (S0 §3): calls apps/api and, on failure, surfaces the
 * ApiErrorEnvelope shape imported from @rentme/contracts (not redeclared
 * here) so a breaking contract change fails typecheck, not just at runtime.
 */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, { cache: 'no-store' });
  if (!res.ok) {
    let envelope: ApiErrorEnvelope;
    try {
      envelope = (await res.json()) as ApiErrorEnvelope;
    } catch {
      envelope = { statusCode: res.status, error: res.statusText || 'Error', message: 'Gagal menghubungi server.' };
    }
    throw new ApiError(envelope);
  }
  return (await res.json()) as T;
}

export interface PingResponse {
  ok: boolean;
}
