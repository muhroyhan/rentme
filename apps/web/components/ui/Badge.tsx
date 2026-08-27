import { type ReactNode } from 'react';

/**
 * Two badge families — never mixed (docs/design/README.md "Dua keluarga
 * badge" / rule P4 in 09-sprint-execution.md §9.3):
 *
 *  - StatusBadge (`.badge` + `.badge-*`) — colored + dot, ONLY for the order
 *    state machine's 5 groups (Kamus Status mesin 1).
 *  - AttrBadge (`.badge-attr` + optional `-strong/-ok/-alert`) — outline,
 *    no dot, for attributes (booking type, cancellation policy, "Utama",
 *    "Hari ini") AND the 4 non-order status machines (verification,
 *    withdrawal, dispute, item publication) per Kamus Status.
 */
export type StatusBadgeTone = 'menunggu' | 'berjalan' | 'perhatian' | 'selesai' | 'negatif';

export interface StatusBadgeProps {
  tone: StatusBadgeTone;
  children: ReactNode;
}

export function StatusBadge({ tone, children }: StatusBadgeProps) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export type AttrBadgeEmphasis = 'strong' | 'ok' | 'alert';

export interface AttrBadgeProps {
  /** `| undefined` explicitly: callers pass a dictionary entry whose emphasis
      is absent for the neutral variant (exactOptionalPropertyTypes). */
  emphasis?: AttrBadgeEmphasis | undefined;
  children: ReactNode;
}

export function AttrBadge({ emphasis, children }: AttrBadgeProps) {
  const cls = emphasis ? `badge-attr badge-attr-${emphasis}` : 'badge-attr';
  return <span className={cls}>{children}</span>;
}
