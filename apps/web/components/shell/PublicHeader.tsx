'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SearchOverlay } from '@/components/ui/SearchOverlay';

export interface PublicHeaderProps {
  variant: 'full' | 'slim';
}

/**
 * §6.2.4 shell-public header, two variants (docs/design/README.md
 * "Header publik punya dua varian"):
 *  - full: dominant search bar + location filter (homepage/item-list/
 *    item-detail/store-detail — searchable, filterable, bookable inventory).
 *  - slim: nav links + a search ICON that opens SearchOverlay — search is
 *    never dropped, just not dominant (terms/faq/blog/panduan).
 */
export function PublicHeader({ variant }: PublicHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      <div className="demo-banner">
        Proyek demo — pembayaran memakai <strong>Xendit sandbox</strong>. Tidak ada transaksi uang sungguhan.{' '}
        <Link href="/panduan">Lihat panduan interaktif →</Link>
      </div>
      <header className="site-header">
        <div className="container bar">
          <Link href="/" className="brand">
            rent<span className="dot">me</span>
          </Link>

          {variant === 'full' ? (
            <div className="searchbar">
              <button className="loc-btn" type="button" aria-haspopup="dialog" aria-label="Ubah wilayah pencarian, saat ini Jakarta Selatan">
                <span aria-hidden="true">📍</span> Jakarta Selatan
              </button>
              <input type="search" placeholder="Cari kamera, tenda, sound system…" aria-label="Cari item" />
              <button className="search-btn" type="button" aria-label="Cari">
                <span aria-hidden="true">🔍</span>
              </button>
            </div>
          ) : (
            <nav className="header-nav" style={{ flex: 1 }}>
              <Link href="/faq">FAQ</Link>
              <Link href="/blog">Blog</Link>
              <Link href="/tentang">Tentang</Link>
              <Link href="/panduan">Panduan</Link>
            </nav>
          )}

          <div className="header-actions">
            {variant === 'slim' && (
              <button className="icon-btn" type="button" aria-label="Cari item" onClick={() => setSearchOpen(true)}>
                <span aria-hidden="true">🔍</span>
              </button>
            )}
            <Link className="icon-btn" href="/keranjang" aria-label="Keranjang, 3 item">
              <span aria-hidden="true">🛒</span>
              <span className="count">3</span>
            </Link>
            <button className="icon-btn" type="button" aria-label="Notifikasi, 2 belum dibaca">
              <span aria-hidden="true">🔔</span>
              <span className="count">2</span>
            </button>
            <Link href="/masuk" className="btn btn-ghost btn-sm">
              Masuk
            </Link>
            <Link href="/daftar" className="btn btn-primary btn-sm">
              Daftar
            </Link>
          </div>
        </div>
      </header>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
