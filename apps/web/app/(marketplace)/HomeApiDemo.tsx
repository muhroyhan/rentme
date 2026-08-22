'use client';

import { useState } from 'react';
import { apiGet, ApiError, type PingResponse } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';

/**
 * S0 FE<->BE tie-in proof (09-sprint-execution.md §9.5 S0 point 3): calls
 * apps/api's example endpoints and renders the result — success via `ping`,
 * failure via `error-demo` rendered through a danger Toast, proving the
 * §2.4.12 error envelope flows end-to-end into the UI (not just that the
 * JSON shape is correct in isolation).
 */
export function HomeApiDemo() {
  const { showToast } = useToast();
  const [pending, setPending] = useState<'ping' | 'error' | null>(null);

  async function callPing() {
    setPending('ping');
    try {
      const res = await apiGet<PingResponse>('/examples/ping');
      showToast({ variant: 'success', title: 'API terhubung', body: `ping -> ${JSON.stringify(res)}` });
    } catch (err) {
      const message = err instanceof ApiError ? err.envelope.message : 'Backend tidak dapat dihubungi.';
      showToast({ variant: 'danger', title: 'Gagal menghubungi API', body: message });
    } finally {
      setPending(null);
    }
  }

  async function callErrorDemo() {
    setPending('error');
    try {
      await apiGet('/examples/error-demo');
      showToast({ variant: 'warning', title: 'Tidak sesuai dugaan', body: 'Endpoint contoh seharusnya mengembalikan error.' });
    } catch (err) {
      if (err instanceof ApiError) {
        showToast({
          variant: 'danger',
          title: err.envelope.error,
          body: `${err.envelope.statusCode} — ${err.envelope.message}`,
        });
      } else {
        showToast({ variant: 'danger', title: 'Backend tidak dapat dihubungi', body: 'apps/api mungkin belum berjalan.' });
      }
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex-gap-3" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
      <button className="btn btn-secondary" type="button" disabled={pending === 'ping'} onClick={callPing}>
        Uji koneksi API (ping)
      </button>
      <button className="btn btn-secondary" type="button" disabled={pending === 'error'} onClick={callErrorDemo}>
        Uji amplop error (error-demo)
      </button>
    </div>
  );
}
