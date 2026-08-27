/**
 * Display-only helpers shared by the account pages.
 *
 * The masking functions exist because `renter/profile.html` shows verified
 * contacts obscured by default (the Shopee pattern, AUD-CMP-03 option B).
 * Masking here is presentation, not protection — the API sends the full value
 * to its owner and only to its owner (§9.1). Nothing on this page may be
 * treated as a security control.
 */

/** `budi.santoso88@gmail.com` -> `bu***********@gmail.com` */
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at <= 0) return email;
  const local = email.slice(0, at);
  const visible = local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(local.length - visible.length, 1))}${email.slice(at)}`;
}

/** `+628123456790` -> `+62 812-****-6790` */
export function maskPhone(phone: string | null): string {
  if (!phone) return '—';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return phone;
  const prefix = digits.slice(2, 5);
  const last = digits.slice(-4);
  return `+62 ${prefix}-****-${last}`;
}

/** Two-letter avatar initials, as the prototypes' `.avatar` shows ("BS"). */
export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]!}${parts[parts.length - 1]![0]!}`.toUpperCase();
}

/**
 * Money arrives as a BIGINT string and is formatted as a string — it never
 * becomes a JS number, so no amount can lose precision on the way to the
 * screen (§2.2).
 */
export function formatRupiah(cents: string): string {
  const negative = cents.startsWith('-');
  const digits = (negative ? cents.slice(1) : cents).replace(/\D/g, '') || '0';
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negative ? '-' : ''}Rp${grouped}`;
}

const MONTHS_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** `2026-01-14T…` -> `Jan 2026`, the "Bergabung" line in profile.html. */
export function formatMonthYear(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return `${MONTHS_ID[date.getMonth()]} ${date.getFullYear()}`;
}
