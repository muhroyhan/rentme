import type { Metadata } from 'next';
import { Suspense } from 'react';
import { VerifyEmail } from './VerifyEmail';

export const metadata: Metadata = {
  title: 'Verifikasi Email',
  robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
  return (
    <main id="main">
      {/* useSearchParams reads the token from the email link, so the component
          renders on the client; the boundary keeps the shell prerenderable. */}
      <Suspense fallback={<div className="auth-wrap" />}>
        <VerifyEmail />
      </Suspense>
    </main>
  );
}
