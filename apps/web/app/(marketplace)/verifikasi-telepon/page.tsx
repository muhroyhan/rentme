import type { Metadata } from 'next';
import { OtpForm } from './OtpForm';

export const metadata: Metadata = {
  title: 'Verifikasi Nomor Telepon',
  robots: { index: false, follow: false },
};

export default function VerifyPhonePage() {
  return (
    <main id="main">
      <OtpForm />
    </main>
  );
}
