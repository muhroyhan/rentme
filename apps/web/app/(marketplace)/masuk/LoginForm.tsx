'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react';
import { AuthCard } from '@/components/shell/AuthCard';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/ToastProvider';
import { ApiError, apiPost } from '@/lib/api';
import {
  consumeSessionExpired,
  peekSessionExpired,
  serverSessionExpired,
  subscribeSessionExpired,
  writeTokens,
} from '@/lib/session';

interface TokenPair {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export function LoginForm() {
  const router = useRouter();
  const { showToast } = useToast();
  // Read from sessionStorage as an external store rather than copied into
  // state inside an effect — the flag is written by the HTTP interceptor,
  // outside React, and that is exactly what this hook is for.
  const expired = useSyncExternalStore(subscribeSessionExpired, peekSessionExpired, serverSessionExpired);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Toast sistem, not an action response: the flag is set by the HTTP
  // interceptor when a refresh fails, and consumed exactly once here so a
  // reload does not re-announce a session that ended long ago.
  useEffect(() => {
    if (!expired) return;
    // Consumed here so a later reload does not re-announce it; the module-level
    // latch keeps this page's banner visible.
    consumeSessionExpired();
    showToast({
      variant: 'warning',
      title: 'Sesi berakhir',
      body: 'Kamu keluar otomatis setelah 30 menit tidak aktif. Masuk lagi untuk melanjutkan.',
    });
  }, [expired, showToast]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const pair = await apiPost<TokenPair>('/auth/login', { email, password });
      writeTokens({ accessToken: pair.access_token, refreshToken: pair.refresh_token });
      router.replace('/akun/profil');
    } catch (err) {
      // Whatever the server said is shown verbatim. The server deliberately
      // answers "no such account" and "wrong password" identically (TC-SEC-09);
      // adding a friendlier client-side distinction here would undo that.
      setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
      setBusy(false);
    }
  }

  return (
    <AuthCard
      banner={
        <>
          Proyek demo — akun demo tersedia di <Link href="/panduan">halaman panduan</Link>
        </>
      }
      title="Masuk ke akunmu"
      footer={
        <>
          Belum punya akun? <Link href="/daftar">Daftar di sini</Link>
        </>
      }
    >
      {expired && (
        <div className="alert alert-warning" style={{ marginBottom: 'var(--space-4)' }}>
          <span className="alert-icon" aria-hidden="true">
            ⏱️
          </span>
          <div>
            <strong>Sesi kamu berakhir.</strong> Silakan masuk kembali untuk melanjutkan.
          </div>
        </div>
      )}

      <form className="stack-4" onSubmit={onSubmit} noValidate>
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
        <div className="field">
          <label htmlFor="password">Kata sandi</label>
          <input
            id="password"
            name="password"
            className="input"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="hint">
            <Link href="/lupa-password">Lupa kata sandi?</Link>
          </div>
        </div>
        {error && <p className="error-text">{error}</p>}
        <Button type="submit" block disabled={busy}>
          {busy ? 'Memproses…' : 'Masuk'}
        </Button>
      </form>

      <div className="divider">ATAU</div>
      <p className="text-xs text-muted" style={{ textAlign: 'center' }}>
        Login sosial (Google/Facebook/Apple) ditunda ke Fase 2 — email &amp; kata sandi sudah menutup alur
        MVP.
      </p>
    </AuthCard>
  );
}
