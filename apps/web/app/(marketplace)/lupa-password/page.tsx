import type { Metadata } from 'next';
import { ForgotPasswordForm } from './ForgotPasswordForm';

export const metadata: Metadata = {
  title: 'Lupa Kata Sandi',
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <main id="main">
      <ForgotPasswordForm />
    </main>
  );
}
