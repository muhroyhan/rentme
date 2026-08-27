'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { sidebarByVariant, type NavGroupDef, type NavLink, type ShellVariant } from './sidebarNav';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useSession } from '@/components/session/SessionProvider';
import { AttrBadge } from '@/components/ui/Badge';
import { identityStatusEntry } from '@/lib/kamus-status';
import { initials } from '@/lib/format';

export interface AppShellProps {
  variant: ShellVariant;
  title: string;
  breadcrumb?: string;
  /** `.app-content-narrow` (900px) — what renter/profile.html and addresses.html use. */
  narrow?: boolean;
  children: ReactNode;
}

function NavItem({
  link,
  pathname,
  onLogout,
}: {
  link: NavLink;
  pathname: string;
  onLogout?: () => void;
}) {
  const icon = (
    <>
      <span className="icon" aria-hidden="true">
        {link.icon}
      </span>{' '}
      {link.label}
    </>
  );

  // "Keluar" is a write — it revokes the refresh-token family server-side
  // (POST /auth/logout) — so it is a button, not a link that merely lands on
  // /masuk while the old session stays valid.
  if (link.action === 'logout') {
    return (
      <button type="button" className="nav-action" onClick={onLogout}>
        {icon}
      </button>
    );
  }

  return (
    <Link
      href={link.href}
      className={pathname === link.href ? 'is-active' : ''}
      aria-current={pathname === link.href ? 'page' : undefined}
    >
      {icon}
    </Link>
  );
}

function NavGroup({ group, pathname }: { group: NavGroupDef; pathname: string }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="nav-group">
      <button
        type="button"
        className="w-full"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%',
          padding: 'var(--space-3)', margin: '0 0 2px', cursor: 'pointer', background: 'none', border: 'none',
          font: 'inherit', color: 'var(--color-fg-inverse-subtle)', fontSize: 'var(--text-xs)',
          fontWeight: 'var(--weight-semibold)', textTransform: 'uppercase', letterSpacing: '.04em',
        }}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {group.title}
        <span aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : undefined, display: 'inline-block' }}>
          ⌄
        </span>
      </button>
      {open && (
        <div className="nav-group-items">
          {group.links.map((link) => (
            <NavItem key={link.href} link={link} pathname={pathname} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * §6.2.4 shell-app — canonical sidebar + `app-topbar` with `<h1>`, used by
 * 27 renter/vendor/admin pages (docs/design/README.md). Three variants
 * (renter/vendor/admin) share this one component; the drawer (≤860px)
 * actually toggles via real state + a real focus trap, per the S0 "utang
 * implementasi" checklist — the prototype only had styled-but-inert markup.
 */
export function AppShell({ variant, title, breadcrumb, narrow = false, children }: AppShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const sidebar = sidebarByVariant[variant];
  const drawerRef = useFocusTrap(drawerOpen, () => setDrawerOpen(false));
  const { me, logout } = useSession();
  const identity = me ? identityStatusEntry(me.identity_status) : null;

  const navContent = (
    <nav aria-label="Navigasi akun">
      {sidebar.topLinks?.map((link) => (
        <NavItem key={link.href} link={link} pathname={pathname} onLogout={() => void logout()} />
      ))}
      {sidebar.groups.map((group) => (
        <NavGroup key={group.title} group={group} pathname={pathname} />
      ))}
      <hr className="sidebar-sep" />
      {sidebar.footerLinks.map((link) => (
        <NavItem key={link.href} link={link} pathname={pathname} onLogout={() => void logout()} />
      ))}
    </nav>
  );

  return (
    <div className={`app-shell${drawerOpen ? ' drawer-open' : ''}`}>
      <aside className="app-sidebar" id="sidebar" ref={drawerOpen ? drawerRef : undefined}>
        <Link href="/" className="brand">
          rent<span className="dot">me</span>
          {variant === 'admin' && <span className="cms-tag"> CMS</span>}
        </Link>
        {navContent}
      </aside>
      <div
        className="drawer-backdrop"
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
      />

      <div className="app-main">
        <div className="app-topbar">
          <div className="flex-gap-3">
            <button
              className="drawer-toggle"
              type="button"
              aria-label="Buka menu navigasi"
              aria-controls="sidebar"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((v) => !v)}
            >
              ☰
            </button>
            <div>
              {breadcrumb && <nav className="breadcrumb mb-0">{breadcrumb}</nav>}
              <h1 className="page-title">{title}</h1>
            </div>
          </div>
          <div className="flex-gap-3">
            {identity && (
              <>
                <span className="text-xs text-muted">Identitas</span>{' '}
                <AttrBadge emphasis={identity.emphasis}>{identity.label}</AttrBadge>
              </>
            )}
            <div className="avatar">{me ? initials(me.full_name) : ' '}</div>
          </div>
        </div>
        <div className={narrow ? 'app-content-narrow' : 'app-content'}>{children}</div>
      </div>
    </div>
  );
}
