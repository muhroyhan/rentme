import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/ToastProvider';
import './globals.css';
import './patterns.css';

export const metadata: Metadata = {
  title: {
    default: 'rentme — Sewa apa pun, dari orang di sekitarmu',
    template: '%s — rentme',
  },
  description:
    'Marketplace rental barang. Temukan kamera, alat pesta, peralatan outdoor, dan lainnya dari vendor terverifikasi di kotamu.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        {/* Root layout, loaded once for the whole app — not a per-page font
            (see docs/design/README.md: Google Fonts is the prototype's only
            network call, kept verbatim here). */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Langsung ke konten
        </a>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
