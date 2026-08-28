import Link from 'next/link';
import type { ReactNode } from 'react';

export interface AuthCardProps {
  /** The demo banner line above the card — every auth prototype carries one. */
  banner: ReactNode;
  title: string;
  /** `register.html` uses the wider 420px card; the rest use 400px. */
  wide?: boolean;
  centered?: boolean;
  children: ReactNode;
  /** The "Belum punya akun? …" line below the card. */
  footer?: ReactNode;
}

/**
 * The "kartu auth terpusat" pattern (§9.2, PAGE-LIST §C.1 no. 6): one shell for
 * all six auth routes — the three prototyped ones (login, register,
 * verify-phone-otp) and the three derived ones (verifikasi-email,
 * lupa-password, reset-password), whose PAGE-LIST delta is content-only.
 *
 * Not `shell-public`: these pages deliberately have no header, no footer and no
 * navigation — the only way out is the brand link or the footer line.
 */
export function AuthCard({ banner, title, wide = false, centered = false, children, footer }: AuthCardProps) {
  return (
    <>
      <div className="demo-banner">{banner}</div>
      <div className="auth-wrap">
        <div className={`auth-card${wide ? ' auth-card-wide' : ''}`}>
          <Link href="/" className="brand">
            rent<span className="dot">me</span>
          </Link>
          <div className="card" style={centered ? { textAlign: 'center' } : undefined}>
            <h1 className="h4">{title}</h1>
            {children}
          </div>
          {footer && <p className="auth-footer-link">{footer}</p>}
        </div>
      </div>
    </>
  );
}
