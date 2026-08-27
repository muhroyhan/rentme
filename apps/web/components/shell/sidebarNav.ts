// Sidebar link lists per shell-app variant, per docs/development/09-sprint-execution.md
// §9.2 "Peta Route Frontend" and the live prototype examples
// (docs/design/prototypes/renter/order-list.html, vendor/item-list.html,
// admin/dashboard.html). Centralized here so <AppShell> doesn't duplicate
// link lists across 27 future pages.

export interface NavLink {
  href: string;
  label: string;
  icon: string; // emoji, aria-hidden — decorative per README "Ikon memakai emoji"
  /**
   * Set on entries that perform a write instead of navigating. "Keluar" must
   * revoke the refresh-token family (POST /auth/logout), so <AppShell> renders
   * it as a button; `href` stays as the destination afterwards.
   */
  action?: 'logout';
}

export interface NavGroupDef {
  title: string;
  links: NavLink[];
}

export interface SidebarDef {
  /** Links rendered flat, directly under the brand, before any collapsible group (e.g. admin Dashboard). */
  topLinks?: NavLink[];
  groups: NavGroupDef[];
  /** Links rendered flat below the sidebar separator (switch-role / logout). */
  footerLinks: NavLink[];
}

export const renterSidebar: SidebarDef = {
  groups: [
    {
      title: 'Akun',
      links: [
        { href: '/akun/profil', label: 'Profil Saya', icon: '👤' },
        { href: '/akun/alamat', label: 'Alamat', icon: '📍' },
        { href: '/akun/identitas', label: 'Identitas (KYC)', icon: '🪪' },
        { href: '/akun/bank', label: 'Info Bank', icon: '🏦' },
      ],
    },
    {
      title: 'Transaksi',
      links: [
        { href: '/items', label: 'Cari Item', icon: '🔍' },
        { href: '/keranjang', label: 'Keranjang', icon: '🛒' },
        { href: '/pesanan', label: 'Order Saya', icon: '📦' },
        { href: '/dispute', label: 'Dispute', icon: '⚖️' },
      ],
    },
    {
      title: 'Keuangan',
      links: [
        { href: '/saldo', label: 'Saldo Saya', icon: '💰' },
        { href: '/penarikan', label: 'Penarikan', icon: '🏧' },
      ],
    },
  ],
  footerLinks: [
    { href: '/vendor/toko/baru', label: 'Buka Toko', icon: '🏬' },
    { href: '/masuk', label: 'Keluar', icon: '🚪', action: 'logout' },
  ],
};

export const vendorSidebar: SidebarDef = {
  groups: [
    {
      title: 'Toko',
      links: [
        { href: '/vendor/toko/pengaturan', label: 'Profil Toko', icon: '🏬' },
        { href: '/vendor/toko/jam', label: 'Jam Operasional', icon: '🕐' },
        { href: '/vendor/toko/libur', label: 'Hari Libur', icon: '📅' },
        { href: '/vendor/toko/ongkir', label: 'Pengaturan Ongkir', icon: '🚚' },
      ],
    },
    {
      title: 'Katalog',
      links: [
        { href: '/vendor/item', label: 'Item Toko', icon: '📦' },
        { href: '/vendor/item/stok', label: 'Stok', icon: '📊' },
        { href: '/vendor/item/kalender', label: 'Kalender Stok', icon: '📆' },
      ],
    },
    {
      title: 'Transaksi',
      links: [
        { href: '/vendor/pesanan', label: 'Order Masuk', icon: '🦺' },
        { href: '/vendor/dispute', label: 'Resolution Center', icon: '⚖️' },
      ],
    },
    {
      title: 'Keuangan',
      links: [
        { href: '/vendor/saldo', label: 'Saldo Toko', icon: '💰' },
        { href: '/vendor/penarikan', label: 'Penarikan', icon: '🏧' },
      ],
    },
  ],
  footerLinks: [
    { href: '/pesanan', label: 'Beralih ke Renter', icon: '🤝' },
    { href: '/masuk', label: 'Keluar', icon: '🚪', action: 'logout' },
  ],
};

export const adminSidebar: SidebarDef = {
  topLinks: [{ href: '/admin', label: 'Dashboard', icon: '📊' }],
  groups: [
    {
      title: 'Pengguna',
      links: [
        { href: '/admin/verifikasi-id', label: 'ID Verification', icon: '🪪' },
        { href: '/admin/member', label: 'Member', icon: '👥' },
        { href: '/admin/pengguna-admin', label: 'Admin Access Control', icon: '🔒' },
      ],
    },
    {
      title: 'Katalog',
      links: [
        { href: '/admin/kategori', label: 'Item Category', icon: '🏷️' },
        { href: '/admin/item', label: 'Item Management', icon: '📦' },
      ],
    },
    {
      title: 'Transaksi',
      links: [
        { href: '/admin/order', label: 'Order Management', icon: '🦺' },
        { href: '/admin/resolution-center', label: 'Resolution Center', icon: '⚖️' },
        { href: '/admin/review', label: 'Review Moderation', icon: '⭐' },
      ],
    },
    {
      title: 'Keuangan',
      links: [{ href: '/admin/withdrawal', label: 'Withdrawal', icon: '💸' }],
    },
  ],
  footerLinks: [{ href: '/masuk', label: 'Keluar', icon: '🚪', action: 'logout' }],
};

export const sidebarByVariant = {
  renter: renterSidebar,
  vendor: vendorSidebar,
  admin: adminSidebar,
} as const;

export type ShellVariant = keyof typeof sidebarByVariant;
