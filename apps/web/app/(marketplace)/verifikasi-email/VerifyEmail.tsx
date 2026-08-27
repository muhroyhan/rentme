'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { AuthCard } from '@/components/shell/AuthCard';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ApiError, apiPost } from '@/lib/api';
import {
  clearPendingRegistration,
  readPendingRegistration,
  serverPendingRegistration,
  subscribePendingRegistration,
} from '@/lib/registration';

type Phase = 'checking' | 'verified' | 'expired' | 'needsToken';

/**
 * PAGE-LIST §C.1 no. 9 — derived from `public/login.html`; the delta is
 * "kartu auth berisi state hasil (berhasil / token kedaluwarsa / kirim ulang),
 * tanpa form". The resend form is that third state, not a fourth screen.
 *
 * No toast on this page: the Peta Aksi → Toast has no row for it, and a page
 * whose whole content is the outcome does not need one to repeat it (rule P3).
 */
export function VerifyEmail() {
  const searchParams = useSearchParams();
  const pending = useSyncExternalStore(
    subscribePendingRegistration,
    readPendingRegistration,
    serverPendingRegistration,
  );
  // From the email link in production; from the tab-scoped demo hand-off while
  // S2b (the email adapter) does not exist yet.
  const token = searchParams.get('token') ?? pending?.emailVerificationToken ?? null;
  // `null` until the verification call settles, so the phase is derived rather
  // than seeded by an effect.
  const [phase, setPhase] = useState<Phase | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [resent, setResent] = useState(false);
  const [demoToken, setDemoToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!token || attemptedRef.current) return;
    attemptedRef.current = true;
    apiPost('/auth/email/verify', { token })
      .then(() => {
        clearPendingRegistration();
        setPhase('verified');
      })
      .catch((err: unknown) => {
        setMessage(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
        setPhase('expired');
      });
  }, [token]);

  async function onResend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      // Always 202, whether or not that address exists or is already verified
      // (TC-SEC-09) — so the confirmation below never confirms an account.
      const res = await apiPost<{ email_verification_token?: string }>('/auth/email/resend', { email });
      setDemoToken(res.email_verification_token ?? null);
      setResent(true);
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  const resendForm = (
    <form className="stack-4 mt-4" onSubmit={onResend} noValidate>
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
      <Button type="submit" block disabled={busy}>
        {busy ? 'Memproses…' : 'Kirim ulang tautan verifikasi'}
      </Button>
    </form>
  );

  const resentConfirmation = (
    <>
      <div className="alert alert-success mt-4">
        <span className="alert-icon" aria-hidden="true">
          ✅
        </span>
        <div>
          <strong>Tautan dikirim.</strong> Jika alamat itu terdaftar dan belum terverifikasi, tautan baru
          sudah dikirim ke sana. Tautan berlaku 7 hari.
        </div>
      </div>
      {demoToken && (
        <p className="text-sm mt-4">
          Mode demo — tidak ada email yang benar-benar terkirim:{' '}
          <Link href={`/verifikasi-email?token=${encodeURIComponent(demoToken)}`}>buka tautan verifikasi</Link>
          .
        </p>
      )}
    </>
  );

  const resolvedPhase: Phase = phase ?? (token ? 'checking' : 'needsToken');

  return (
    <AuthCard
      banner="Proyek demo — email belum benar-benar dikirim sampai adapter email (S2b) terpasang"
      title={resolvedPhase === 'verified' ? 'Email terverifikasi' : 'Verifikasi email'}
      footer={
        <>
          Sudah terverifikasi? <Link href="/masuk">Masuk di sini</Link>
        </>
      }
    >
      {resolvedPhase === 'checking' && <p className="text-sm text-muted">Memeriksa tautan…</p>}

      {resolvedPhase === 'verified' && (
        <>
          <div className="alert alert-success">
            <span className="alert-icon" aria-hidden="true">
              ✅
            </span>
            <div>
              <strong>Email kamu terverifikasi.</strong> Satu langkah selesai — verifikasi identitas (KYC)
              masih diperlukan sebelum bisa menyewa.
            </div>
          </div>
          <Link href="/masuk" className="btn btn-primary btn-block mt-4">
            Masuk ke akunmu
          </Link>
        </>
      )}

      {resolvedPhase === 'expired' && (
        <>
          <div className="alert alert-warning">
            <span className="alert-icon" aria-hidden="true">
              ⏱️
            </span>
            <div>
              <strong>Tautan tidak berlaku lagi.</strong> {message} Minta tautan baru di bawah.
            </div>
          </div>
          {resent ? resentConfirmation : resendForm}
        </>
      )}

      {resolvedPhase === 'needsToken' && (
        <>
          <p className="text-sm text-muted">
            Buka tautan verifikasi dari emailmu, atau minta tautan baru di sini.
          </p>
          {resent ? resentConfirmation : resendForm}
        </>
      )}
    </AuthCard>
  );
}
