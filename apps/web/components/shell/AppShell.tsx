'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { sidebarByVariant, type NavGroupDef, type ShellVariant } from './sidebarNav';
import { useFocusTrap } from '@/hooks/useFocusTrap';

export interface AppShellProps {
  variant: ShellVariant;
  title: string;
  breadcrumb?: string;
  children: ReactNode;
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
            <Link key={link.href} href={link.href} className={pathname === link.href ? 'is-active' : ''} aria-current={pathname === link.href ? 'page' : undefined}>
              <span className="icon" aria-hidden="true">
                {link.icon}
              </span>{' '}
              {link.label}
            </Link>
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
export function AppShell({ variant, title, breadcrumb, children }: AppShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const sidebar = sidebarByVariant[variant];
  const drawerRef = useFocusTrap(drawerOpen, () => setDrawerOpen(false));

  const navContent = (
    <nav aria-label="Navigasi akun">
      {sidebar.topLinks?.map((link) => (
        <Link key={link.href} href={link.href} className={pathname === link.href ? 'is-active' : ''} aria-current={pathname === link.href ? 'page' : undefined}>
          <span className="icon" aria-hidden="true">
            {link.icon}
          </span>{' '}
          {link.label}
        </Link>
      ))}
      {sidebar.groups.map((group) => (
        <NavGroup key={group.title} group={group} pathname={pathname} />
      ))}
      <hr className="sidebar-sep" />
      {sidebar.footerLinks.map((link) => (
        <Link key={link.href} href={link.href}>
          <span className="icon" aria-hidden="true">
            {link.icon}
          </span>{' '}
          {link.label}
        </Link>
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
          <div className="flex-gap-2">
            <div className="avatar">RM</div>
          </div>
        </div>
        <div className="app-content">{children}</div>
      </div>
    </div>
  );
}
