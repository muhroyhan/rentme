import Link from 'next/link';
import { PublicHeader } from '@/components/shell/PublicHeader';
import { SiteFooter } from '@/components/shell/SiteFooter';
import { HomeApiDemo } from './HomeApiDemo';

const jsonLdWebsite = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'rentme',
  url: 'https://rentme.example/',
  potentialAction: {
    '@type': 'SearchAction',
    target: 'https://rentme.example/items?q={search_term_string}',
    'query-input': 'required name=search_term_string',
  },
};

const jsonLdOrg = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'rentme',
  url: 'https://rentme.example/',
  description: 'Proyek demo marketplace rental — pembayaran memakai sandbox.',
};

/**
 * S0 skeleton homepage (09-sprint-execution.md §9.5 S0 point 7): proves the
 * shell + tokens are wired for real — PublicHeader(full) + hero using
 * --display-1 + SiteFooter, plus the FE<->BE error-envelope demo below.
 * Not a real feature page; feature pages start in S1+.
 */
export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdWebsite) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdOrg) }} />
      <PublicHeader variant="full" />
      <main id="main">
        <section className="container" style={{ padding: 'var(--space-8) 0 var(--space-7)', textAlign: 'center' }}>
          <h1 className="text-display1" style={{ maxWidth: '18ch', margin: '0 auto var(--space-4)' }}>
            Sewa apa pun, dari orang di sekitarmu
          </h1>
          <p className="text-lg text-muted" style={{ maxWidth: '52ch', margin: '0 auto var(--space-6)' }}>
            Kamera, alat pesta, peralatan outdoor, sampai perkakas — sewa harian atau per jam dari vendor
            terverifikasi di kotamu.
          </p>
          <div className="mt-6">
            <HomeApiDemo />
          </div>
        </section>

        <section className="section-tight container">
          <div className="location-card" style={{ background: 'var(--color-surface)', borderRadius: 'var(--radius-lg)', padding: 'var(--space-6)', textAlign: 'center' }}>
            <h3>Punya barang menganggur?</h3>
            <p className="text-muted">
              Buka toko dan sewakan barangmu — vendor menerima 90–97% dari harga sewa setelah service fee.
            </p>
            <Link href="/daftar" className="btn btn-primary">
              Mulai jadi vendor
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
