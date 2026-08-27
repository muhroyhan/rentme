import type { ApiErrorEnvelope } from '@rentme/contracts';
import { clearTokens, markSessionExpired, readTokens, writeTokens } from './session';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

export class ApiError extends Error {
  envelope: ApiErrorEnvelope;

  constructor(envelope: ApiErrorEnvelope) {
    super(envelope.message);
    this.name = 'ApiError';
    this.envelope = envelope;
  }

  get status(): number {
    return this.envelope.statusCode;
  }

  /**
   * §2.4.12 — the SCREAMING_SNAKE_CASE machine code. It lives in the envelope's
   * `error` field, not a separate `code` field; branching on `message` instead
   * would break the moment a copy edit lands.
   */
  get code(): string {
    return this.envelope.error;
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: Method;
  body?: unknown;
  /** Attach the access token and, on 401, rotate it once before giving up. */
  auth?: boolean;
}

async function toEnvelope(res: Response): Promise<ApiErrorEnvelope> {
  try {
    return (await res.json()) as ApiErrorEnvelope;
  } catch {
    return {
      statusCode: res.status,
      error: res.statusText || 'Error',
      message: 'Gagal menghubungi server.',
    };
  }
}

async function send(path: string, options: RequestOptions, accessToken?: string): Promise<Response> {
  const { method = 'GET', body } = options;
  return fetch(`${API_BASE_URL}${path}`, {
    method,
    cache: 'no-store',
    headers: {
      ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
      ...(accessToken ? { authorization: `Bearer ${accessToken}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

/**
 * One refresh in flight at a time. Three components mounting together (shell,
 * page, widget) would otherwise each rotate the refresh token; the second
 * rotation would look like a replay of the first and the backend would revoke
 * the whole family — logging the user out for being logged in.
 */
let refreshInFlight: Promise<string | null> | null = null;

async function rotateTokens(): Promise<string | null> {
  const stored = readTokens();
  if (!stored) return null;

  const res = await send('/auth/refresh', { method: 'POST', body: { refresh_token: stored.refreshToken } });
  if (!res.ok) return null;

  const pair = (await res.json()) as { access_token: string; refresh_token: string };
  writeTokens({ accessToken: pair.access_token, refreshToken: pair.refresh_token });
  return pair.access_token;
}

function refreshOnce(): Promise<string | null> {
  refreshInFlight ??= rotateTokens()
    .catch(() => null)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

/**
 * The HTTP interceptor §9.5 S1 point 3 calls for: `POST /auth/refresh` has no
 * button of its own. A 401 on an authenticated call rotates the pair once and
 * replays the request; if the rotation itself fails the session is over —
 * tokens are dropped and `/masuk` is told to raise the "Sesi berakhir" toast.
 *
 * Note this is convenience, not protection: the authorization decision is the
 * server's, made where the data is touched (§9.1). Losing the token here only
 * changes what the user is shown, never what they are allowed to read.
 */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let accessToken = options.auth ? readTokens()?.accessToken : undefined;

  if (options.auth && !accessToken) {
    markSessionExpired();
    throw new ApiError({ statusCode: 401, error: 'Unauthorized', message: 'Sesi berakhir.' });
  }

  let res = await send(path, options, accessToken);

  if (res.status === 401 && options.auth) {
    const rotated = await refreshOnce();
    if (!rotated) {
      clearTokens();
      markSessionExpired();
      throw new ApiError(await toEnvelope(res));
    }
    accessToken = rotated;
    res = await send(path, options, accessToken);
  }

  if (!res.ok) throw new ApiError(await toEnvelope(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export function apiGet<T>(path: string, auth = false): Promise<T> {
  return apiRequest<T>(path, { auth });
}

export function apiPost<T>(path: string, body?: unknown, auth = false): Promise<T> {
  return apiRequest<T>(path, { method: 'POST', body: body ?? {}, auth });
}

export function apiPatch<T>(path: string, body: unknown, auth = false): Promise<T> {
  return apiRequest<T>(path, { method: 'PATCH', body, auth });
}

export function apiDelete<T>(path: string, auth = false): Promise<T> {
  return apiRequest<T>(path, { method: 'DELETE', auth });
}

export interface PingResponse {
  ok: boolean;
}
