import type { ReactNode } from 'react';
import { SessionProvider } from '@/components/session/SessionProvider';

/**
 * Every route in the `(app)` group is behind a session, so `GET /me` is loaded
 * once here rather than by each page. Layouts persist across navigations
 * inside the group, so moving between /akun/profil, /akun/alamat and /pesanan
 * does not re-fetch it.
 */
export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
