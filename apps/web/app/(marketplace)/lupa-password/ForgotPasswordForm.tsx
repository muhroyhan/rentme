'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { AuthCard } from '@/components/shell/AuthCard';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ApiError, apiPost } from '@/lib/api';

/**
 * PAGE-LIST §C.1 no. 10 — derived from `public/login.html`; the delta is
 * "satu field email + pesan konfirmasi pengiriman".
 *
 * The confirmation is deliberately the same whether or not the address exists:
 * the endpoint always answers 202 (TC-SEC-09), and a page that said "we could
 * not find that address" would hand back exactly the fact the endpoint refuses
 * to disclose.
 */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiPost<{ reset_token?: string }>('/auth/password/forgot', { email });
      setDemoToken(res.reset_token ?? null);
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthCard
      banner="Proyek demo — email belum benar-benar dikirim sampai adapter email (S2b) terpasang"
      title="Lupa kata sandi"
      footer={
        <>
          Ingat kata sandimu? <Link href="/masuk">Masuk di sini</Link>
        </>
      }
    >
      {sent ? (
        <>
          <div className="alert alert-success">
            <span className="alert-icon" aria-hidden="true">
              ✉️
            </span>
            <div>
              <strong>Cek emailmu.</strong> Jika alamat itu terdaftar, tautan untuk mengatur ulang kata sandi
              sudah dikirim ke sana. Tautan berlaku 2 jam.
            </div>
          </div>
          {demoToken && (
            <p className="text-sm mt-4">
              Mode demo — tidak ada email yang benar-benar terkirim:{' '}
              <Link href={`/reset-password?token=${encodeURIComponent(demoToken)}`}>
                buka tautan reset kata sandi
              </Link>
              .
            </p>
          )}
        </>
      ) : (
        <>
          <p className="text-sm text-muted">
            Masukkan email akunmu. Kami kirim tautan untuk mengatur ulang kata sandi.
          </p>
          <form className="stack-4 mt-4" onSubmit={onSubmit} noValidate>
            <Input
              id="email"
              name="email"
              type="email"
              label="Email"
              placeholder="nama@email.com"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {error && <p className="error-text">{error}</p>}
            <Button type="submit" block disabled={busy}>
              {busy ? 'Memproses…' : 'Kirim tautan reset'}
            </Button>
          </form>
        </>
      )}
    </AuthCard>
  );
}
