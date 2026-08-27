import type { Metadata } from 'next';
import { RegisterForm } from './RegisterForm';

export const metadata: Metadata = {
  title: 'Daftar',
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <main id="main">
      <RegisterForm />
    </main>
  );
}
