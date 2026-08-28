'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, apiGet, apiPost } from '@/lib/api';
import { clearTokens, readTokens } from '@/lib/session';

/** `GET /me` (§2.4.1) — the shape the topbar and the profile page both read. */
export interface Me {
  id: string;
  email: string;
  full_name: string;
  phone_number: string | null;
  email_verified: boolean;
  phone_verified: boolean;
  identity_status: string;
  balance_cents: string;
  created_at: string;
}

interface SessionContextValue {
  me: Me | null;
  loading: boolean;
  reload: () => Promise<void>;
  /** Optimistic local patch after PATCH /me returns, so the topbar name follows. */
  setMe: (me: Me) => void;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

/**
 * Loads `GET /me` **once** for the whole `(app)` group and hands it to
 * `<AppShell>` (name, `identity_status`, `balance_cents`) and to the account
 * pages — the FE<->BE tie-in §9.5 S1 point 3 names for that endpoint. One
 * fetch per navigation into the group, not one per component that needs a
 * field from it.
 *
 * The redirect below is navigation, not authorization: it decides what is
 * *shown*. Whether the data may be read is decided server-side at the point
 * that touches it, and stays decided there even if this component is bypassed
 * (§9.1).
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  /** Re-reads `GET /me` from an event handler (e.g. after PATCH /me). */
  const reload = useCallback(async () => {
    setMe(await apiGet<Me>('/me', true));
  }, []);

  // The fetch is issued from the effect but every state update happens in a
  // promise callback, so the effect body itself never cascades a render.
  useEffect(() => {
    if (!readTokens()) {
      router.replace('/masuk');
      return;
    }
    let cancelled = false;
    apiGet<Me>('/me', true)
      .then((data) => {
        if (cancelled) return;
        setMe(data);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoading(false);
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          // api.ts has already dropped the tokens and flagged the expiry;
          // /masuk raises the "Sesi berakhir" toast when it reads that flag.
          router.replace('/masuk');
          return;
        }
        throw error;
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const logout = useCallback(async () => {
    const stored = readTokens();
    clearTokens();
    if (stored) {
      // Best effort: the family is revoked server-side, but a network failure
      // must not leave the browser holding tokens it has already discarded.
      await apiPost('/auth/logout', { refresh_token: stored.refreshToken }).catch(() => undefined);
    }
    router.replace('/masuk');
  }, [router]);

  const value = useMemo<SessionContextValue>(
    () => ({ me, loading, reload, setMe, logout }),
    [me, loading, reload, logout],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within a SessionProvider');
  return ctx;
}
