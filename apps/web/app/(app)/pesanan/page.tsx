import type { Metadata } from 'next';
import { AppShell } from '@/components/shell/AppShell';
import { EmptyState } from '@/components/ui/EmptyState';

export const metadata: Metadata = {
  title: 'Order Saya',
};

/**
 * Shell-app skeleton demo (not a real feature page — S1+ builds the actual
 * order list). Exists in S0 only so <AppShell variant="renter"> — the
 * sidebar, drawer toggle, and its focus-trap — is exercised by something
 * real rather than only by unit-level component code, and so the Playwright
 * smoke test can prove the Drawer utang implementasi actually works.
 */
export default function OrderListSkeletonPage() {
  return (
    <AppShell variant="renter" title="Order Saya" breadcrumb="Akun / Order Saya">
      <EmptyState icon="📦" title="Belum ada order">
        Halaman ini adalah kerangka shell-app dari S0 — daftar order sungguhan dibangun mulai S1+.
      </EmptyState>
    </AppShell>
  );
}
