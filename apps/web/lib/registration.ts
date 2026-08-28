/**
 * Hand-off between the three registration steps (daftar -> verifikasi-telepon
 * -> verifikasi-email), kept in `sessionStorage` rather than the URL.
 *
 * The email verification token is only in the browser at all because S2b (the
 * email adapter) does not exist yet and the API hands it back as an honest demo
 * affordance (§7.2.4, §2.4.1). Putting it in a query string would additionally
 * write it into history and into any shared link; a tab-scoped key keeps the
 * shortcut from outliving the tab. It must stop being returned — and this file
 * must lose that field — when S2b lands.
 *
 * Exposed as a `useSyncExternalStore` source rather than read into state inside
 * an effect: `sessionStorage` *is* an external store, and reading it that way
 * keeps the components free of the cascading-render pattern React 19 now
 * flags.
 */

const KEY = 'rentme.pending_registration';

export interface PendingRegistration {
  phoneNumber: string;
  emailVerificationToken?: string | undefined;
}

// getSnapshot must return a stable reference for unchanged data, or React
// re-renders forever. The raw string is the cache key.
let cachedRaw: string | null = null;
let cachedValue: PendingRegistration | null = null;

function parse(raw: string | null): PendingRegistration | null {
  if (raw === cachedRaw) return cachedValue;
  cachedRaw = raw;
  try {
    cachedValue = raw ? (JSON.parse(raw) as PendingRegistration) : null;
  } catch {
    cachedValue = null;
  }
  return cachedValue;
}

export function stashPendingRegistration(pending: PendingRegistration): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(pending));
  } catch {
    /* storage disabled — the user re-enters the phone number on the next step */
  }
}

export function readPendingRegistration(): PendingRegistration | null {
  if (typeof window === 'undefined') return null;
  try {
    return parse(window.sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function clearPendingRegistration(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}

/**
 * Only another tab can change this key underneath us, and that fires `storage`.
 * Writes from this tab are followed by a navigation, so nothing else needs to
 * be notified.
 */
export function subscribePendingRegistration(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
}

/** Server render: no browser storage exists, so there is nothing pending. */
export function serverPendingRegistration(): PendingRegistration | null {
  return null;
}
