'use client';

import { type ReactNode } from 'react';
import { Dialog } from './Dialog';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}

/** §6.2.4 Modal — `.modal-overlay` / `.modal` / `.modal-header` / `.modal-footer`. */
export function Modal({ open, onClose, title, children, footer, wide = false }: ModalProps) {
  const titleId = 'modal-title';
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId}>
      <div className={`modal${wide ? ' modal-wide' : ''}`}>
        <div className="modal-header">
          <h2 className="h6 mb-0" id={titleId}>
            {title}
          </h2>
          <button className="modal-close" type="button" aria-label="Tutup" onClick={onClose}>
            &times;
          </button>
        </div>
        <div>{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </Dialog>
  );
}
