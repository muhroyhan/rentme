'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AuthCard } from '@/components/shell/AuthCard';
import { Button } from '@/components/ui/Button';
import { ApiError, apiPost } from '@/lib/api';

const PASSWORD_MIN_LENGTH = 8;

/**
 * PAGE-LIST §C.1 no. 11 — derived from `public/login.html`; the delta is
 * "dua field password + state token kedaluwarsa (401 §2.4.12)".
 *
 * The token is used once: a second submit of the same link fails server-side
 * (TC-TOK-05), which is why the expired state below is reachable from a link
 * that worked five minutes ago.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [expired, setExpired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmation) {
      setError('Kedua kata sandi belum sama.');
      return;
    }
    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(`Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter.`);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await apiPost('/auth/password/reset', { token, new_password: password });
      router.replace('/masuk');
    } catch (err) {
      setBusy(false);
      if (err instanceof ApiError && err.status === 401) {
        setExpired(true);
        setError(err.message);
        return;
      }
      setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
    }
  }

  const expiredState = (
    <>
      <div className="alert alert-warning">
        <span className="alert-icon" aria-hidden="true">
          ⏱️
        </span>
        <div>
          <strong>Tautan reset tidak berlaku lagi.</strong> {error ?? 'Tautan berlaku 2 jam dan hanya sekali pakai.'}
        </div>
      </div>
      <Link href="/lupa-password" className="btn btn-primary btn-block mt-4">
        Minta tautan baru
      </Link>
    </>
  );

  return (
    <AuthCard
      banner="Proyek demo — email belum benar-benar dikirim sampai adapter email (S2b) terpasang"
      title="Atur ulang kata sandi"
      footer={
        <>
          Ingat kata sandimu? <Link href="/masuk">Masuk di sini</Link>
        </>
      }
    >
      {!token || expired ? (
        expiredState
      ) : (
        <form className="stack-4 mt-4" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor="password">Kata sandi baru</label>
            <input
              id="password"
              name="password"
              className="input"
              type="password"
              placeholder={`Minimal ${PASSWORD_MIN_LENGTH} karakter`}
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="password-confirmation">Ulangi kata sandi baru</label>
            <input
              id="password-confirmation"
              name="password_confirmation"
              className="input"
              type="password"
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              required
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
            />
          </div>
          {error && <p className="error-text">{error}</p>}
          <Button type="submit" block disabled={busy}>
            {busy ? 'Memproses…' : 'Simpan kata sandi baru'}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
