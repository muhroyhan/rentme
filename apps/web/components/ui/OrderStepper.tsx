/**
 * §6.2.4 audit-added component — OrderStepper, 5 fixed stages:
 * Bayar → Konfirmasi → Serah-terima → Sewa → Selesai
 * (docs/design/README.md "OrderStepper — 5 tahap tetap").
 *
 * Tone is NOT its own color mapping — it is a projection of the order status
 * dictionary's `kelas_badge` column (badge-menunggu/-berjalan/-selesai ->
 * normal/primary; badge-perhatian -> warning; badge-negatif -> offtrack,
 * no stage). Callers pass `stage` (1-5) and `tone` computed from the status
 * dictionary, not invented locally.
 */
export type OrderStepperTone = 'normal' | 'warning';

export interface OrderStepperProps {
  stage: number; // 1-5, or 0 for offtrack (cancelled/declined)
  tone?: OrderStepperTone;
  offtrackMessage?: string;
}

const STAGES = ['Bayar', 'Konfirmasi', 'Serah-terima', 'Sewa', 'Selesai'];

export function OrderStepper({ stage, tone = 'normal', offtrackMessage }: OrderStepperProps) {
  if (stage <= 0) {
    return <div className="stepper-offtrack">{offtrackMessage ?? 'Order berada di luar jalur normal.'}</div>;
  }
  return (
    <ol className="order-stepper">
      {STAGES.map((label, i) => {
        const step = i + 1;
        let cls = '';
        if (step < stage) cls = 'is-done';
        else if (step === stage) cls = tone === 'warning' ? 'is-current-warn' : 'is-current';
        return (
          <li key={label} className={cls}>
            {label}
          </li>
        );
      })}
    </ol>
  );
}
