'use client';

import { type ReactNode, useCallback, useEffect } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  /** `.modal-overlay` vs `.modal-overlay search-overlay` (SearchOverlay). */
  overlayClassName?: string;
}

/**
 * Shared floating-layer shell for Modal + SearchOverlay (docs/design/README.md
 * "Satu mekanisme untuk seluruh lapisan mengambang"): same `.modal-overlay`
 * class + `hidden` attribute the prototype used, but driven by real React
 * state instead of inline onclick, and wired to useFocusTrap for the
 * focus-trap / Esc / focus-return utang implementasi (S0).
 */
export function Dialog({ open, onClose, labelledBy, children, overlayClassName = 'modal-overlay' }: DialogProps) {
  const containerRef = useFocusTrap(open, onClose);

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  const handleOverlayClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) onClose();
    },
    [onClose],
  );

  return (
    <div
      className={overlayClassName}
      role="presentation"
      hidden={!open}
      onMouseDown={handleOverlayClick}
    >
      {open && (
        <div ref={containerRef} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1}>
          {children}
        </div>
      )}
    </div>
  );
}
