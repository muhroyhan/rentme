'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AppShell } from '@/components/shell/AppShell';
import { AttrBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { SkeletonLine } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/ToastProvider';
import { ApiError, apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api';

interface Address {
  id: string;
  label: string | null;
  recipient_name: string;
  recipient_phone: string;
  address_line: string;
  postal_code: string | null;
  district_id: string;
  district_name: string;
  city_id: string;
  city_name: string;
  province_name: string;
  is_primary: boolean;
}

interface City {
  id: string;
  name: string;
  province_name: string;
}

interface District {
  id: string;
  city_id: string;
  name: string;
}

interface FormState {
  label: string;
  recipientName: string;
  recipientPhone: string;
  addressLine: string;
  cityId: string;
  districtId: string;
  postalCode: string;
  isPrimary: boolean;
}

const EMPTY_FORM: FormState = {
  label: '',
  recipientName: '',
  recipientPhone: '',
  addressLine: '',
  cityId: '',
  districtId: '',
  postalCode: '',
  isPrimary: false,
};

/**
 * `renter/addresses.html` — the "daftar + form modal" pattern.
 *
 * Deviation, recorded deliberately: the prototype renders the form as a card
 * *below* the list, but PAGE-LIST §C.2 no. 2 and §9.5 S1 both call it a "form
 * modal". Two sources against one, and the modal reuses the focus trap /
 * Esc / focus-return already settled in S0 — so the modal wins and this note
 * exists so nobody "fixes" it back later.
 *
 * `recipient_name` / `recipient_phone` are in §2.2.1 but missing from the
 * prototype's form; `postal_code` is in the prototype but missing from §2.2.1.
 * Both are honoured — the prototype is treated as incomplete, not as wrong.
 */
export function AddressesView() {
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [cities, setCities] = useState<City[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadAddresses = useCallback(async () => {
    setAddresses(await apiGet<Address[]>('/me/addresses', true));
  }, []);

  useEffect(() => {
    apiGet<Address[]>('/me/addresses', true)
      .then(setAddresses)
      .catch((err: unknown) =>
        setListError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.'),
      );
    apiGet<City[]>('/regions/cities').then(setCities).catch(() => setCities([]));
  }, []);

  // REQ-ADDR-07 cascade: districts are always those of the selected city, and
  // a city change clears the stale district rather than leaving a mismatch
  // that only the server would catch.
  useEffect(() => {
    if (!form.cityId) return;
    let cancelled = false;
    void apiGet<District[]>(`/regions/districts?cityId=${form.cityId}`).then((rows) => {
      if (cancelled) return;
      setDistricts(rows);
      setForm((prev) =>
        rows.some((d) => d.id === prev.districtId) ? prev : { ...prev, districtId: rows[0]?.id ?? '' },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [form.cityId]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, isPrimary: (addresses?.length ?? 0) === 0 });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(address: Address) {
    setEditing(address);
    setForm({
      label: address.label ?? '',
      recipientName: address.recipient_name,
      recipientPhone: address.recipient_phone,
      addressLine: address.address_line,
      cityId: address.city_id,
      districtId: address.district_id,
      postalCode: address.postal_code ?? '',
      isPrimary: address.is_primary,
    });
    setError(null);
    setModalOpen(true);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);

    const payload = {
      label: form.label || undefined,
      recipient_name: form.recipientName,
      recipient_phone: form.recipientPhone,
      address_line: form.addressLine,
      district_id: Number(form.districtId),
      postal_code: form.postalCode || undefined,
      is_primary: form.isPrimary,
    };

    try {
      const saved = editing
        ? await apiPatch<Address>(`/me/addresses/${editing.id}`, payload, true)
        : await apiPost<Address>('/me/addresses', payload, true);
      await loadAddresses();
      setModalOpen(false);
      showToast({
        variant: 'success',
        title: 'Alamat disimpan',
        body: saved.is_primary
          ? `Alamat “${saved.label ?? saved.district_name}” disimpan sebagai alamat utama.`
          : `Alamat “${saved.label ?? saved.district_name}” disimpan.`,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  async function makePrimary(address: Address) {
    setListError(null);
    try {
      await apiPatch<Address>(`/me/addresses/${address.id}`, { is_primary: true }, true);
      await loadAddresses();
      showToast({
        variant: 'success',
        title: 'Alamat disimpan',
        body: `Alamat “${address.label ?? address.district_name}” disimpan sebagai alamat utama.`,
      });
    } catch (err) {
      // No toast: the Peta Aksi → Toast has no failure row for this page, and
      // borrowing the success title for a failure would be worse than an
      // inline message (rule P3).
      setListError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
    }
  }

  /** No confirmation, per the prototype and the Peta Aksi → Toast note: an
      address is recreatable, so a modal here would cost more than it saves. */
  async function remove(address: Address) {
    setListError(null);
    try {
      await apiDelete(`/me/addresses/${address.id}`, true);
      await loadAddresses();
      showToast({
        variant: 'success',
        title: 'Alamat dihapus',
        body: `Alamat “${address.label ?? address.district_name}” dihapus dari daftar.`,
      });
    } catch (err) {
      setListError(err instanceof ApiError ? err.message : 'Gagal menghubungi server.');
    }
  }

  return (
    <AppShell variant="renter" title="Alamat Saya" breadcrumb="Akun / Alamat" narrow>
      <div className="page-head">
        <div>
          <p className="text-muted mb-0">
            Primary address wajib ada agar kamu bisa menyewa (REQ-ADDR-01).
          </p>
        </div>
        <Button type="button" onClick={openCreate}>
          + Tambah alamat
        </Button>
      </div>

      {listError && (
        <div className="alert alert-danger" style={{ marginBottom: 'var(--space-4)' }}>
          <span className="alert-icon" aria-hidden="true">
            ⛔
          </span>
          <div>{listError}</div>
        </div>
      )}

      {addresses === null && (
        <div className="stack-4" aria-hidden="true">
          <SkeletonLine width="w-80" />
          <SkeletonLine width="w-60" />
        </div>
      )}

      {addresses?.length === 0 && (
        <EmptyState
          icon="📍"
          title="Belum ada alamat"
          action={
            <Button type="button" onClick={openCreate}>
              + Tambah alamat
            </Button>
          }
        >
          Tambahkan alamat pertamamu — alamat pertama otomatis menjadi alamat utama.
        </EmptyState>
      )}

      {addresses?.map((address) => (
        <Card key={address.id} className="addr-card">
          <div>
            <div className="flex-gap-2">
              <strong>{address.label ?? 'Alamat'}</strong>
              {address.is_primary && <AttrBadge emphasis="strong">Utama</AttrBadge>}
            </div>
            <p className="text-sm mb-0 mt-2">
              {address.address_line}
              <br />
              Kec. {address.district_name}
              <br />
              {address.city_name}, {address.province_name} {address.postal_code ?? ''}
              <br />
              <span className="text-muted">
                {address.recipient_name} · {address.recipient_phone}
              </span>
            </p>
          </div>
          <div className="flex-gap-2">
            {!address.is_primary && (
              <Button variant="secondary" size="sm" type="button" onClick={() => void makePrimary(address)}>
                Jadikan utama
              </Button>
            )}
            <Button variant="secondary" size="sm" type="button" onClick={() => openEdit(address)}>
              Ubah
            </Button>
            <Button variant="ghost" size="sm" type="button" onClick={() => void remove(address)}>
              Hapus
            </Button>
          </div>
        </Card>
      ))}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Ubah Alamat' : 'Tambah Alamat'}
      >
        <form className="stack-4" onSubmit={onSubmit} noValidate>
          <Input
            id="label-alamat"
            name="label"
            label="Label alamat"
            placeholder="mis. Rumah, Kantor"
            value={form.label}
            onChange={(e) => setForm({ ...form, label: e.target.value })}
          />

          <div className="field-row">
            <Input
              id="penerima"
              name="recipient_name"
              label="Nama penerima"
              required
              value={form.recipientName}
              onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
            />
            <Input
              id="telepon-penerima"
              name="recipient_phone"
              type="tel"
              label="Telepon penerima"
              placeholder="0812xxxxxxx"
              required
              value={form.recipientPhone}
              onChange={(e) => setForm({ ...form, recipientPhone: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="alamat-lengkap">Alamat lengkap</label>
            <textarea
              id="alamat-lengkap"
              name="address_line"
              className="textarea"
              placeholder="Jalan, nomor, RT/RW"
              required
              value={form.addressLine}
              onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
            />
          </div>

          <div className="field-row">
            <Select
              id="kota"
              name="city_id"
              label="Kota"
              required
              value={form.cityId}
              onChange={(e) => {
                // Clearing the districts here, rather than in an effect, keeps
                // the stale list of the previous city from ever being shown.
                setDistricts([]);
                setForm({ ...form, cityId: e.target.value, districtId: '' });
              }}
              options={[
                { value: '', label: 'Pilih kota' },
                ...cities.map((city) => ({ value: city.id, label: city.name })),
              ]}
            />
            <Select
              id="kecamatan"
              name="district_id"
              label="Kecamatan"
              required
              disabled={districts.length === 0}
              value={form.districtId}
              onChange={(e) => setForm({ ...form, districtId: e.target.value })}
              options={
                districts.length === 0
                  ? [{ value: '', label: 'Pilih kota dulu' }]
                  : districts.map((district) => ({ value: district.id, label: district.name }))
              }
            />
          </div>

          <div style={{ maxWidth: '160px' }}>
            <Input
              id="kode-pos"
              name="postal_code"
              label="Kode pos"
              placeholder="12730"
              inputMode="numeric"
              value={form.postalCode}
              onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.isPrimary}
              // The first address is primary whatever the box says — the rule
              // lives in the domain (shouldForcePrimary), so the control is
              // simply disabled rather than lying about the outcome.
              disabled={(addresses?.length ?? 0) === 0 || (editing?.is_primary ?? false)}
              onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })}
            />{' '}
            Jadikan alamat utama
          </label>

          {error && <p className="error-text">{error}</p>}

          <div className="flex-gap-2">
            <Button type="submit" disabled={busy || !form.districtId}>
              {busy ? 'Menyimpan…' : 'Simpan alamat'}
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
