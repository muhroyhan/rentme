'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type ToastVariant = 'success' | 'warning' | 'danger' | 'info';

export interface ToastInput {
  variant: ToastVariant;
  title: string;
  body?: string;
}

interface ToastItem extends ToastInput {
  id: number;
}

interface ToastContextValue {
  showToast: (toast: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let nextId = 1;

/**
 * S0 utang implementasi: Toast's focus behavior on appearance was left
 * explicitly undefined by the prototype (docs/design/README.md "Yang belum
 * diverifikasi" / 09-sprint-execution.md §9.3). Decision made here: Toast
 * does NOT steal focus. It is announced purely via role="status" +
 * aria-live="polite" on the stack container, because a transient status
 * message should never yank focus away from whatever a keyboard/screen-reader
 * user is doing. Do not add autoFocus/.focus() calls to Toast — that would
 * silently reverse this decision.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: ToastInput) => {
      const id = nextId++;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => dismiss(id), 6000);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.variant}`}>
            <span aria-hidden="true">
              {toast.variant === 'success' && '✅'}
              {toast.variant === 'warning' && '⚠️'}
              {toast.variant === 'danger' && '⛔'}
              {toast.variant === 'info' && 'ℹ️'}
            </span>
            <div className="toast-body">
              <span className="toast-title">{toast.title}</span>
              {toast.body && <div className="text-xs text-muted">{toast.body}</div>}
            </div>
            <button
              className="toast-close"
              type="button"
              aria-label="Tutup notifikasi"
              onClick={() => dismiss(toast.id)}
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}
