import type { AttrBadgeEmphasis } from '@/components/ui/Badge';

/**
 * Kamus Status — the single source of truth for status labels
 * (docs/design/README.md), transcribed here so no page writes a status string
 * inline (rule P2). One status = one label = one badge class, and the label
 * belongs to the *state machine*, not to the badge family.
 *
 * Only Mesin 2 (verification) is populated: it is the only state machine S1
 * puts on screen. Later sprints add their machines to this file rather than
 * inventing labels next to the markup that renders them.
 */

/** Mesin 2 — Verifikasi (KYC pengguna & toko) · keluarga `.badge-attr`. */
export type IdentityStatus = 'unverified' | 'pendingReview' | 'verified' | 'rejected';

export interface StatusEntry {
  label: string;
  emphasis?: AttrBadgeEmphasis | undefined;
}

export const IDENTITY_STATUS: Record<IdentityStatus, StatusEntry> = {
  unverified: { label: 'Belum Diverifikasi' },
  pendingReview: { label: 'Menunggu Tinjauan Admin' },
  verified: { label: 'Terverifikasi', emphasis: 'ok' },
  rejected: { label: 'Ditolak', emphasis: 'alert' },
};

/**
 * The API sends the enum value from the database (§2.2.1). An unknown value
 * means the schema moved ahead of this dictionary — show the raw value rather
 * than an invented label, so the mismatch is visible instead of papered over.
 */
export function identityStatusEntry(status: string): StatusEntry {
  return IDENTITY_STATUS[status as IdentityStatus] ?? { label: status };
}
