import Link from 'next/link';

/** §6.2.4 shell-public footer — `.site-footer` / `.footer-grid`, 4 columns + brand column. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="brand">
              rent<span className="dot">me</span>
            </Link>
            <p className="footer-blurb mt-3">
              Marketplace rental barang — sewa kamera, alat pesta, dan peralatan outdoor dari vendor terverifikasi di
              kotamu.
            </p>
            <span className="footer-sandbox-badge">🧪 Proyek demo — pembayaran sandbox</span>
          </div>
          <div>
            <h5>Jelajahi</h5>
            <ul>
              <li>
                <Link href="/items">Kamera &amp; Videografi</Link>
              </li>
              <li>
                <Link href="/items">Perlengkapan Pesta</Link>
              </li>
              <li>
                <Link href="/items">Outdoor &amp; Camping</Link>
              </li>
            </ul>
          </div>
          <div>
            <h5>Untuk Vendor</h5>
            <ul>
              <li>
                <Link href="/daftar">Cara membuka toko</Link>
              </li>
              <li>
                <Link href="/terms">Biaya layanan</Link>
              </li>
            </ul>
          </div>
          <div>
            <h5>Bantuan</h5>
            <ul>
              <li>
                <Link href="/faq">FAQ</Link>
              </li>
              <li>
                <Link href="/panduan">Cara kerja rentme</Link>
              </li>
            </ul>
          </div>
          <div>
            <h5>Legal</h5>
            <ul>
              <li>
                <Link href="/terms">Terms of Use</Link>
              </li>
              <li>
                <Link href="/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link href="/cookie">Cookie Policy</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 rentme. Proyek portofolio non-komersial.</span>
          <span>
            <Link href="/tentang">Tentang rentme</Link> · <Link href="/panduan">Panduan interaktif</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
