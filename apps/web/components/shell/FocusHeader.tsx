import Link from 'next/link';

export interface FocusHeaderProps {
  backHref: string;
  backLabel: string;
}

/**
 * §6.2.4 shell-focus header (checkout only). Exactly two exits: a
 * contextual "back" action and the logo as universal way home. No cart
 * icon, no bell, no menu, no sidebar, no footer — see docs/design/README.md
 * "shell-focus". The exit-guard confirmation pattern for these two exits is
 * S6 (checkout) scope, not S0 — S0 only ships the shell.
 */
export function FocusHeader({ backHref, backLabel }: FocusHeaderProps) {
  return (
    <header className="focus-header">
      <div className="container bar">
        <Link href={backHref} className="btn btn-secondary btn-sm">
          <span aria-hidden="true">&larr;</span> {backLabel}
        </Link>
        <Link href="/" className="brand">
          rent<span className="dot">me</span>
        </Link>
        <span className="focus-secure">
          <span aria-hidden="true">🔒</span> Pembayaran terenkripsi
        </span>
      </div>
    </header>
  );
}
