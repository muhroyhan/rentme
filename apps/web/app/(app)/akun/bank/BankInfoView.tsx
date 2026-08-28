'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { AttrBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { SkeletonLine } from '@/components/ui/Skeleton';
import { ApiError, apiGet, apiPost } from '@/lib/api';

interface BankInfo {
  id: string;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  is_primary: boolean;
}

const EMPTY_FORM = { bankName: '', accountNumber: '', accountHolderName: '', isPrimary: false };

/**
 * PAGE-LIST §C.2 no. 4 — derived from `renter/addresses.html`. The stated
 * delta is exactly two things: the bank/number/holder fields, and the gate
 * banner "wajib sebelum withdraw" (REQ-FIN-09). Everything else is the parent
 * page's list + modal pattern, unchanged.
 *
 * The gate itself is not enforced here — it is enforced in S13, server-side,
 * where the withdrawal is actually created. This banner only tells the user in
 * advance; it is not the check (§9.1).
 *
 * No toast: the Peta Aksi → Toast has no row for this page, and inventing a
 * title would break rule P3. The result is shown inline instead.
 */
export function BankInfoView() {
  const [accounts, setAccounts] = useState<BankInfo[] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saved, setSaved] = useState<BankInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setAccounts(await apiGet<BankInfo[]>('/me/bank-infos', true));
  }, []);

  function handleLoadError(err: unknown) {
    setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
  }

  useEffect(() => {
    apiGet<BankInfo[]>('/me/bank-infos', true).then(setAccounts).catch(handleLoadError);
  }, []);

  function openCreate() {
    setForm({ ...EMPTY_FORM, isPrimary: (accounts?.length ?? 0) === 0 });
    setError(null);
    setModalOpen(true);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await apiPost<BankInfo>(
        '/me/bank-infos',
        {
          bank_name: form.bankName,
          account_number: form.accountNumber,
          account_holder_name: form.accountHolderName,
          is_primary: form.isPrimary,
        },
        true,
      );
      await load();
      setModalOpen(false);
      setSaved(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell variant="renter" title="Info Bank" breadcrumb="Akun / Info Bank" narrow>
      <div className="alert alert-warning" style={{ marginBottom: 'var(--space-6)' }}>
        <span className="alert-icon" aria-hidden="true">
          🏦
        </span>
        <div>
          <strong>Rekening wajib diisi sebelum menarik saldo.</strong> Penarikan (REQ-FIN-09) hanya bisa
          diajukan ke rekening yang sudah tercatat di sini, atas nama kamu sendiri.
        </div>
      </div>

      <div className="page-head">
        <div>
          <p className="text-muted mb-0">
            Rekening tujuan pencairan saldo. Satu rekening ditandai <strong>Utama</strong> dan dipakai secara
            bawaan.
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          + Tambah rekening
        </Button>
      </div>

      {saved && (
        <div className="alert alert-success" style={{ marginBottom: 'var(--space-4)' }}>
          <span className="alert-icon" aria-hidden="true">
            ✅
          </span>
          <div>
            Rekening {saved.bank_name} a.n. {saved.account_holder_name} tersimpan
            {saved.is_primary ? ' sebagai rekening utama' : ''}.
          </div>
        </div>
      )}

      {accounts === null && (
        <div className="stack-4" aria-hidden="true">
          <SkeletonLine width="w-80" />
          <SkeletonLine width="w-60" />
        </div>
      )}

      {accounts?.length === 0 && (
        <EmptyState
          icon="🏦"
          title="Belum ada rekening"
          action={
            <Button type="button" onClick={openCreate}>
              + Tambah rekening
            </Button>
          }
        >
          Tambahkan rekening tujuan pencairan sebelum mengajukan penarikan.
        </EmptyState>
      )}

      {accounts?.map((account) => (
        <Card key={account.id} className="bank-row">
          <div>
            <div className="flex-gap-2">
              <strong>{account.bank_name}</strong>
              {account.is_primary && <AttrBadge emphasis="strong">Utama</AttrBadge>}
            </div>
            <p className="text-sm mb-0 mt-2">
              <span className="mono">{account.account_number}</span>
              <br />
              <span className="text-muted">a.n. {account.account_holder_name}</span>
            </p>
          </div>
        </Card>
      ))}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Rekening">
        <form className="stack-4" onSubmit={onSubmit} noValidate>
          <Input
            id="bank-name"
            name="bank_name"
            label="Nama bank"
            placeholder="mis. BCA, Mandiri, BNI"
            required
            value={form.bankName}
            onChange={(e) => setForm({ ...form, bankName: e.target.value })}
          />
          <Input
            id="account-number"
            name="account_number"
            label="Nomor rekening"
            inputMode="numeric"
            required
            value={form.accountNumber}
            onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
          />
          <Input
            id="account-holder"
            name="account_holder_name"
            label="Nama pemilik rekening"
            hint="Harus sama dengan nama pada akun rentme kamu."
            required
            value={form.accountHolderName}
            onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
          />

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.isPrimary}
              disabled={(accounts?.length ?? 0) === 0}
              onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
            />{' '}
            Jadikan rekening utama
          </label>

          {error && <p className="error-text">{error}</p>}

          <div className="flex-gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? 'Menyimpan…' : 'Simpan rekening'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
