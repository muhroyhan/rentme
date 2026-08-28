import type { Metadata } from 'next';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = {
  title: 'Masuk',
  // `public/login.html` carries <meta name="robots" content="noindex">, and so
  // does every other auth route: they are session surfaces, not content.
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main id="main">
      <LoginForm />
    </main>
  );
}
