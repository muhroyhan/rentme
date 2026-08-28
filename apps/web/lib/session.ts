/**
 * Token storage for the browser session.
 *
 * localStorage, not an httpOnly cookie — a deliberate, temporary choice.
 * Frontend (Vercel) and backend (Render) do not yet share a parent domain, so
 * a cross-site cookie is not usable (§5.2.1). The exposure that creates is
 * reduced rather than ignored: refresh tokens rotate on every use and a replay
 * revokes the entire family server-side, so a captured token has a short
 * useful life. Moving to httpOnly cookies once the domains align is known
 * follow-up work, not a forgotten shortcut.
 */

const ACCESS_TOKEN_KEY = 'rentme.access_token';
const REFRESH_TOKEN_KEY = 'rentme.refresh_token';

export interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

export function readTokens(): StoredTokens | null {
  if (!isBrowser()) return null;
  try {
    const accessToken = window.localStorage.getItem(ACCESS_TOKEN_KEY);
    const refreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!accessToken || !refreshToken) return null;
    return { accessToken, refreshToken };
  } catch {
    // Private mode / storage disabled — treat as signed out rather than
    // crashing the whole page on a storage exception.
    return null;
  }
}

export function writeTokens(tokens: StoredTokens): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  } catch {
    /* storage unavailable — the session simply will not survive a reload */
  }
}

export function clearTokens(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    /* nothing to clear */
  }
}

/**
 * Set when a refresh fails, read once by /masuk to raise the "Sesi berakhir"
 * toast. A one-shot flag rather than a query parameter so the message cannot be
 * reproduced by anyone who simply shares the URL.
 */
const SESSION_EXPIRED_KEY = 'rentme.session_expired';

export function markSessionExpired(): void {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.setItem(SESSION_EXPIRED_KEY, '1');
  } catch {
    /* ignored */
  }
}

/**
 * Latched for the lifetime of the module: once /masuk has decided this arrival
 * followed an expired session, that stays true while the page is open, so the
 * banner does not vanish the moment the flag is consumed.
 */
let expiredLatched = false;

/** `useSyncExternalStore` snapshot — reads the flag without consuming it. */
export function peekSessionExpired(): boolean {
  if (expiredLatched) return true;
  if (!isBrowser()) return false;
  try {
    expiredLatched = window.sessionStorage.getItem(SESSION_EXPIRED_KEY) === '1';
  } catch {
    expiredLatched = false;
  }
  return expiredLatched;
}

/** Server render: nothing is known about the browser's session yet. */
export function serverSessionExpired(): boolean {
  return false;
}

/** Only another tab can change this key underneath us; that fires `storage`. */
export function subscribeSessionExpired(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}

/**
 * Removes the flag so a later reload does not announce an expiry that has
 * already been reported. The latch above keeps the current page's banner up.
 */
export function consumeSessionExpired(): void {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.removeItem(SESSION_EXPIRED_KEY);
  } catch {
    /* nothing to clear */
  }
}
