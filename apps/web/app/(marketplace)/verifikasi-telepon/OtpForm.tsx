'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import { AuthCard } from '@/components/shell/AuthCard';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/ToastProvider';
import { ApiError, apiPost } from '@/lib/api';
import { maskPhone } from '@/lib/format';
import {
  readPendingRegistration,
  serverPendingRegistration,
  subscribePendingRegistration,
} from '@/lib/registration';

const OTP_LENGTH = 6;

interface OtpRequestResponse {
  expires_at: string;
  demo_code?: string;
}

function formatCountdown(seconds: number): string {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function OtpForm() {
  const router = useRouter();
  const { showToast } = useToast();
  // sessionStorage read as an external store: the hand-off is written by the
  // previous page, outside React.
  const pending = useSyncExternalStore(
    subscribePendingRegistration,
    readPendingRegistration,
    serverPendingRegistration,
  );
  const [digits, setDigits] = useState<string[]>(Array<string>(OTP_LENGTH).fill(''));
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  // React StrictMode runs effects twice in development. Without this guard the
  // second run asks for a second code and immediately trips the 60s cooldown.
  const requestedRef = useRef(false);

  /** The resend button — an event handler, so plain async/await is fine here. */
  const requestCode = useCallback(
    async (phoneNumber: string) => {
      try {
        const res = await apiPost<OtpRequestResponse>('/auth/otp/request', {
          phone_number: phoneNumber,
        });
        setDemoCode(res.demo_code ?? null);
        setCooldown(60);
        setError(null);
        showToast({
          variant: 'success',
          title: 'Kode terkirim',
          body: `Kode 6 digit dikirim ulang ke ${maskPhone(phoneNumber)}. Berlaku 5 menit.`,
        });
      } catch (err) {
        if (err instanceof ApiError && err.code === 'OTP_RESEND_COOLDOWN') {
          // A code is already in flight — show the real remaining cooldown
          // instead of an error the user can do nothing about.
          const remaining = Number(err.envelope.details?.retry_after_ms ?? 0);
          setCooldown(Math.ceil(remaining / 1000));
          return;
        }
        setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
      }
    },
    [showToast],
  );

  // The first code is requested on arrival. The work happens in the promise
  // callbacks, so the effect body itself updates no state.
  useEffect(() => {
    if (!pending || requestedRef.current) return;
    requestedRef.current = true;
    const phoneNumber = pending.phoneNumber;
    apiPost<OtpRequestResponse>('/auth/otp/request', { phone_number: phoneNumber })
      .then((res) => {
        setDemoCode(res.demo_code ?? null);
        setCooldown(60);
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.code === 'OTP_RESEND_COOLDOWN') {
          setCooldown(Math.ceil(Number(err.envelope.details?.retry_after_ms ?? 0) / 1000));
          return;
        }
        setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
      });
  }, [pending]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => setCooldown((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  function setDigit(index: number, value: string) {
    const clean = value.replace(/\D/g, '');
    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean.slice(-1);
      return next;
    });
    if (clean) inputsRef.current[index + 1]?.focus();
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index]) {
      inputsRef.current[index - 1]?.focus();
    }
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    event.preventDefault();
    const next = Array<string>(OTP_LENGTH).fill('');
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i]!;
    setDigits(next);
    inputsRef.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  }

  async function onVerify() {
    if (!pending) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost('/auth/otp/verify', {
        phone_number: pending.phoneNumber,
        otp_code: digits.join(''),
      });
      router.push('/verifikasi-email');
    } catch (err) {
      setBusy(false);
      showToast({
        variant: 'danger',
        title: 'Kode salah',
        body: 'Kode yang kamu masukkan tidak cocok atau sudah kedaluwarsa. Minta kode baru.',
      });
      setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
    }
  }

  return (
    <AuthCard
      banner="OTP disimulasikan di proyek ini — tidak ada SMS sungguhan (REQ-AUTH-03 memakai stub)"
      title="Verifikasi Nomor Telepon"
      centered
    >
      {!pending ? (
        <p className="text-sm text-muted">
          Tidak ada pendaftaran yang menunggu verifikasi di tab ini.{' '}
          <Link href="/daftar">Mulai pendaftaran</Link>.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted">
            Kami mengirim kode 6 digit ke <strong>{maskPhone(pending.phoneNumber)}</strong>
          </p>

          {demoCode && (
            <div className="alert alert-info" style={{ textAlign: 'left' }}>
              <span className="alert-icon" aria-hidden="true">
                🧪
              </span>
              <div>
                <strong>Mode demo — kode OTP:</strong>{' '}
                <span
                  className="mono"
                  style={{ fontSize: 'var(--text-lg)', fontWeight: 'var(--weight-bold)' }}
                >
                  {demoCode}
                </span>
              </div>
            </div>
          )}

          <div className="otp-inputs">
            {digits.map((digit, index) => (
              <input
                // Six boxes carry no identity of their own; position is the key.
                key={index}
                ref={(el) => {
                  inputsRef.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                maxLength={1}
                value={digit}
                aria-label={`Digit ${index + 1} dari ${OTP_LENGTH}`}
                onChange={(e) => setDigit(index, e.target.value)}
                onKeyDown={(e) => onKeyDown(index, e)}
                onPaste={onPaste}
              />
            ))}
          </div>

          {error && <p className="error-text">{error}</p>}

          <p className="countdown">
            {cooldown > 0 ? (
              <>
                Kirim ulang kode dalam <strong className="mono">{formatCountdown(cooldown)}</strong>
              </>
            ) : (
              'Kode belum sampai? Kirim ulang sekarang.'
            )}
          </p>

          <Button
            type="button"
            block
            className="mt-4"
            disabled={busy || digits.some((d) => !d)}
            onClick={() => void onVerify()}
          >
            {busy ? 'Memproses…' : 'Verifikasi'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            block
            className="mt-2"
            disabled={cooldown > 0}
            onClick={() => void requestCode(pending.phoneNumber)}
          >
            Kirim ulang kode
          </Button>
        </>
      )}
    </AuthCard>
  );
}
