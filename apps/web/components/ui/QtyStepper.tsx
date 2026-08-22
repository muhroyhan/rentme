export interface QtyStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  label?: string;
}

/** §6.2.4 audit-added component — QtyStepper, `.qty-stepper` (AUD-CMP-06). */
export function QtyStepper({ value, min = 1, max = 99, onChange, label = 'Kuantitas' }: QtyStepperProps) {
  return (
    <div className="qty-stepper" role="group" aria-label={label}>
      <button type="button" disabled={value <= min} aria-label="Kurangi" onClick={() => onChange(Math.max(min, value - 1))}>
        −
      </button>
      <input className="qty-val" type="text" inputMode="numeric" readOnly value={value} aria-label={label} />
      <button type="button" disabled={value >= max} aria-label="Tambah" onClick={() => onChange(Math.min(max, value + 1))}>
        +
      </button>
    </div>
  );
}
