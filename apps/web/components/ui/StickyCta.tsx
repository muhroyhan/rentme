import { type ReactNode } from 'react';

export interface StickyCtaProps {
  total: string;
  note?: string;
  action: ReactNode;
}

/**
 * §6.2.4 audit-added component — `.sticky-cta`. Only rendered ≤860px by CSS
 * (`@media (min-width: 861px) { .sticky-cta { display: none; } }`, ported
 * verbatim in globals.css). Never rendered inside shell-focus (checkout),
 * per docs/design/README.md.
 */
export function StickyCta({ total, note, action }: StickyCtaProps) {
  return (
    <div className="sticky-cta">
      <div className="cta-price">
        <span className="cta-total money">{total}</span>
        {note && <span className="cta-note">{note}</span>}
      </div>
      {action}
    </div>
  );
}
