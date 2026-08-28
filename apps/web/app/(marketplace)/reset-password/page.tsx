import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResetPasswordForm } from './ResetPasswordForm';

export const metadata: Metadata = {
  title: 'Atur Ulang Kata Sandi',
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <main id="main">
      {/* The reset token arrives as a query parameter, read on the client. */}
      <Suspense fallback={<div className="auth-wrap" />}>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
