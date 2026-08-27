'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AuthCard } from '@/components/shell/AuthCard';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/ToastProvider';
import { ApiError, apiPost } from '@/lib/api';
import { stashPendingRegistration } from '@/lib/registration';

interface RegisterResponse {
  user_id: string;
  email_verification_token?: string;
}

export function RegisterForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [localPhone, setLocalPhone] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setEmailError(null);
    setPhoneError(null);
    setFormError(null);

    const phoneNumber = `+62${localPhone.replace(/\D/g, '').replace(/^0+/, '')}`;

    try {
      const created = await apiPost<RegisterResponse>('/auth/register', {
        full_name: fullName,
        email,
        phone_number: phoneNumber,
        password,
      });
      stashPendingRegistration({
        phoneNumber,
        emailVerificationToken: created.email_verification_token,
      });
      router.push('/verifikasi-telepon');
    } catch (err) {
      setBusy(false);
      if (!(err instanceof ApiError)) {
        setFormError('Gagal menghubungi server.');
        return;
      }
      // §2.4.12 / KLR-M: registration answers 409 explicitly rather than hiding
      // the collision — the rate limit, not vagueness, is what stops this from
      // becoming a bulk address-checking oracle (see the S1 summary in §9.5).
      if (err.code === 'EMAIL_ALREADY_REGISTERED') {
        setEmailError('Email sudah terdaftar.');
        showToast({
          variant: 'danger',
          title: 'Email sudah terdaftar',
          body: 'Alamat itu sudah dipakai. Masuk dengan akun tersebut atau pakai email lain.',
        });
        return;
      }
      if (err.code === 'PHONE_ALREADY_REGISTERED') {
        setPhoneError(err.message);
        return;
      }
      setFormError(err.message);
    }
  }

  return (
    <AuthCard
      banner="Proyek demo — data KTP/dokumen tidak diverifikasi ke instansi nyata"
      title="Buat akun baru"
      wide
      footer={
        <>
          Sudah punya akun? <Link href="/masuk">Masuk di sini</Link>
        </>
      }
    >
      <p className="text-sm text-muted">
        Butuh 3 verifikasi: email, nomor telepon, dan identitas — sebelum bisa menyewa.
      </p>

      <form className="stack-4 mt-4" onSubmit={onSubmit} noValidate>
        <Input
          id="fullname"
          name="full_name"
          label="Nama lengkap"
          placeholder="Nama sesuai KTP"
          autoComplete="name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            className={`input${emailError ? ' is-invalid' : ''}`}
            type="email"
            placeholder="nama@email.com"
            autoComplete="email"
            aria-invalid={Boolean(emailError)}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {emailError && (
            <p className="error-text">
              {emailError} <Link href="/masuk">Masuk di sini</Link>?
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="phone">Nomor telepon</label>
          <div className="input-group">
            <input
              className="input"
              style={{ maxWidth: '80px', flex: 'none' }}
              value="+62"
              readOnly
              aria-label="Kode negara"
            />
            <input
              id="phone"
              name="phone_number"
              className={`input${phoneError ? ' is-invalid' : ''}`}
              type="tel"
              placeholder="812xxxxxxx"
              autoComplete="tel-national"
              aria-invalid={Boolean(phoneError)}
              required
              value={localPhone}
              onChange={(e) => setLocalPhone(e.target.value)}
            />
          </div>
          {phoneError ? (
            <p className="error-text">{phoneError}</p>
          ) : (
            <p className="hint">Dipakai untuk verifikasi OTP di langkah berikutnya.</p>
          )}
        </div>

        <div className="field">
          <label htmlFor="pw">Kata sandi</label>
          <input
            id="pw"
            name="password"
            className="input"
            type="password"
            placeholder="Minimal 8 karakter"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <label className="checkbox-row">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} required /> Saya
          menyetujui <Link href="/terms">Terms of Use</Link> &amp; <Link href="/privacy">Privacy Policy</Link>
        </label>

        {formError && <p className="error-text">{formError}</p>}

        <Button type="submit" block disabled={busy || !agreed}>
          {busy ? 'Memproses…' : 'Lanjutkan ke verifikasi telepon'}
        </Button>
      </form>
    </AuthCard>
  );
}
