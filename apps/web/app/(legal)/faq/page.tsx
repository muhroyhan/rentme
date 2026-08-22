import type { Metadata } from 'next';
import { PublicHeader } from '@/components/shell/PublicHeader';
import { SiteFooter } from '@/components/shell/SiteFooter';

export const metadata: Metadata = {
  title: 'FAQ',
};

/**
 * Slim shell-public skeleton demo — exists in S0 only to exercise
 * <PublicHeader variant="slim"> (the search-icon + SearchOverlay path) with
 * something real. Real FAQ content is out of scope for S0 (C4 applies once
 * this page carries real content, in a later sprint).
 */
export default function FaqSkeletonPage() {
  return (
    <>
      <PublicHeader variant="slim" />
      <main id="main" className="container prose section">
        <h1>FAQ</h1>
        <p className="text-muted">Kerangka shell-public ramping dari S0 — isi FAQ sungguhan dibangun di sprint konten.</p>
      </main>
      <SiteFooter />
    </>
  );
}
