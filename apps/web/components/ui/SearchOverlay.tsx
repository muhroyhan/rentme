'use client';

import { useState } from 'react';
import { Dialog } from './Dialog';

export interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

/**
 * §6.2.4 audit-added component. The slim PublicHeader variant (terms, faq,
 * blog, panduan) never drops search — it opens this overlay instead
 * (docs/design/README.md "Ramping" header rule). Built on the same Dialog
 * shell as Modal, so it shares the focus-trap/Esc/focus-return mechanism.
 */
export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const titleId = 'search-overlay-title';

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} overlayClassName="modal-overlay search-overlay">
      <div className="search-panel">
        <div className="search-head">
          <h2 className="h6 mb-0" id={titleId}>
            Cari item
          </h2>
          <button className="modal-close" type="button" aria-label="Tutup pencarian" onClick={onClose}>
            &times;
          </button>
        </div>
        <div className="searchbar">
          <input
            type="search"
            placeholder="Cari kamera, tenda, sound system…"
            aria-label="Cari item"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <button className="search-btn" type="button" aria-label="Cari">
            <span aria-hidden="true">🔍</span>
          </button>
        </div>
        <p className="search-hint">Ketik untuk mencari item, toko, atau kategori.</p>
        <ul className="search-suggest">
          <li>
            <a href="/items?kategori=kamera">Kamera &amp; Videografi</a>
          </li>
          <li>
            <a href="/items?kategori=outdoor">Outdoor &amp; Camping</a>
          </li>
          <li>
            <a href="/items?kategori=pesta">Perlengkapan Pesta</a>
          </li>
        </ul>
      </div>
    </Dialog>
  );
}
