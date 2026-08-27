'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useSession, type Me } from '@/components/session/SessionProvider';
import { AppShell } from '@/components/shell/AppShell';
import { AttrBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { SkeletonLine } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/ToastProvider';
import { ApiError, apiPatch } from '@/lib/api';
import { formatMonthYear, formatRupiah, initials, maskEmail, maskPhone } from '@/lib/format';
import { identityStatusEntry } from '@/lib/kamus-status';

/**
 * `renter/profile.html`. The Shopee pattern the prototype documents inline
 * (AUD-CMP-03 option B): a non-sensitive field is an input with its own Save,
 * a verified contact is read-only and masked with an "Ubah" that starts the
 * verification flow, and the password leaves the form entirely.
 *
 * That split is enforced by the API too, not just by this layout: `PATCH /me`
 * accepts `full_name` and nothing else (§2.4.1), so an email swapped in by
 * hand here is rejected server-side rather than merely hidden client-side.
 */
export function ProfileView() {
  const { me, loading, setMe } = useSession();
  const { showToast } = useToast();
  // Derived, not copied into state by an effect: the field shows what the user
  // has typed, and falls back to what the server last returned.
  const [draftName, setDraftName] = useState<string | null>(null);
  const fullName = draftName ?? me?.full_name ?? '';
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const updated = await apiPatch<Me>('/me', { full_name: fullName }, true);
      setMe(updated);
      setDraftName(null);
      showToast({
        variant: 'success',
        title: 'Profil disimpan',
        body: 'Nama tampilan diperbarui. Email dan telepon tidak berubah.',
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  const identity = me ? identityStatusEntry(me.identity_status) : null;

  return (
    <AppShell variant="renter" title="Profil Saya" breadcrumb="Akun / Profil Saya" narrow>
      {loading || !me || !identity ? (
        <div className="stack-4" aria-hidden="true">
          <SkeletonLine width="w-40" />
          <SkeletonLine width="w-80" />
          <SkeletonLine width="w-60" />
          <SkeletonLine width="w-80" />
        </div>
      ) : (
        <>
          <div className="profile-hero">
            <div className="avatar">{initials(me.full_name)}</div>
            <div>
              <h2 className="mb-1">{me.full_name}</h2>
              <p className="text-muted mb-0">
                {me.email} · {maskPhone(me.phone_number)}
              </p>
              <div className="stat-mini">
                <div>
                  Saldo: <span className="val">{formatRupiah(me.balance_cents)}</span>
                </div>
                <div>
                  Bergabung: <span className="val">{formatMonthYear(me.created_at)}</span>
                </div>
              </div>
            </div>
          </div>

          {me.identity_status !== 'verified' && (
            <div className="alert alert-warning">
              <span className="alert-icon" aria-hidden="true">
                🪪
              </span>
              <div>
                <strong>Verifikasi identitas belum selesai.</strong> Kamu perlu menyelesaikan KYC sebelum bisa
                menyewa barang. <Link href="/akun/identitas">Lengkapi sekarang →</Link>
              </div>
            </div>
          )}

          <h2 className="h5 mt-6">Peran akun</h2>
          <p className="text-sm text-muted">
            Peran melekat pada kepemilikan toko — satu akun bisa jadi renter dan vendor sekaligus
            (REQ-AUTH-11).
          </p>
          <div className="role-switch">
            <div className="role-pill is-active">
              <strong>🧍 Renter</strong>
              <p className="text-xs text-muted mb-0">Aktif</p>
            </div>
            <div className="role-pill">
              <strong>🏪 Vendor</strong>
              <p className="text-xs text-muted mb-0">Belum punya toko</p>
              <Link href="/vendor/toko/baru" className="btn btn-ghost btn-sm mt-2">
                Buka toko →
              </Link>
            </div>
          </div>

          <h2 className="h5 mt-6">Informasi akun</h2>
          <Card>
            <form className="stack-4" onSubmit={onSave} noValidate>
              <div style={{ maxWidth: '420px' }}>
                <Input
                  id="fullname"
                  name="full_name"
                  label="Nama lengkap"
                  hint="Ditampilkan kepada vendor pada order kamu."
                  required
                  value={fullName}
                  onChange={(e) => setDraftName(e.target.value)}
                />
              </div>
              {error && <p className="error-text">{error}</p>}
              <Button type="submit" style={{ alignSelf: 'start' }} disabled={busy}>
                {busy ? 'Menyimpan…' : 'Simpan Perubahan'}
              </Button>
            </form>

            <h3 className="h6 mt-6">Kontak terverifikasi</h3>
            <p className="text-sm text-muted">
              Disamarkan secara bawaan. Mengubahnya memicu verifikasi ulang (REQ-AUTH-02).
            </p>

            <div className="data-row">
              <span className="k">Email</span>
              <span className="v">
                <span className="masked">{maskEmail(me.email)}</span>{' '}
                {me.email_verified ? (
                  <AttrBadge emphasis="ok">Terverifikasi</AttrBadge>
                ) : (
                  <AttrBadge>Belum Diverifikasi</AttrBadge>
                )}
              </span>
              {me.email_verified ? (
                // REQ-AUTH-02's change-of-email flow has no endpoint yet, and
                // PATCH /me rejects the field outright. A dead control that
                // says so beats one that looks live and does nothing.
                <Button
                  variant="ghost"
                  size="sm"
                  type="button"
                  disabled
                  title="Alur ganti email belum tersedia di sprint ini."
                >
                  Ubah
                </Button>
              ) : (
                <Link href="/verifikasi-email" className="btn btn-ghost btn-sm">
                  Verifikasi
                </Link>
              )}
            </div>

            <div className="data-row">
              <span className="k">Nomor telepon</span>
              <span className="v">
                <span className="masked">{maskPhone(me.phone_number)}</span>{' '}
                {me.phone_verified ? (
                  <AttrBadge emphasis="ok">Terverifikasi</AttrBadge>
                ) : (
                  <AttrBadge>Belum Diverifikasi</AttrBadge>
                )}
              </span>
              <Link href="/verifikasi-telepon" className="btn btn-ghost btn-sm">
                Ubah
              </Link>
            </div>

            <div className="data-row">
              <span className="k">Identitas (KYC)</span>
              <span className="v">
                <AttrBadge emphasis={identity.emphasis}>{identity.label}</AttrBadge>
              </span>
              <Link href="/akun/identitas" className="btn btn-ghost btn-sm">
                Lihat
              </Link>
            </div>
          </Card>

          <h2 className="h5 mt-6">Keamanan</h2>
          <Card>
            <div className="flex-between flex-wrap" style={{ gap: 'var(--space-3)' }}>
              <div>
                <strong className="text-sm">Kata sandi</strong>
                <p className="text-xs text-muted mb-0">
                  Kata sandi tidak pernah ditampilkan sebagai isian di halaman ini. Mengubahnya lewat tautan
                  sekali pakai yang berlaku 2 jam.
                </p>
              </div>
              <Link href="/lupa-password" className="btn btn-secondary btn-sm">
                Ubah Kata Sandi
              </Link>
            </div>
          </Card>
        </>
      )}
    </AppShell>
  );
}
