import { type ReactNode } from 'react';

export interface PriceRow {
  label: string;
  amount: string;
  muted?: boolean;
  deduction?: boolean;
}

export interface PriceBreakdownProps {
  title?: string;
  rows: PriceRow[];
  total: { label: string; amount: string };
  note?: ReactNode;
}

/** §6.1.2 P2 / §6.2.4 PriceBreakdown — `.price-breakdown`. */
export function PriceBreakdown({ title = 'Rincian Harga', rows, total, note }: PriceBreakdownProps) {
  return (
    <div className="price-breakdown">
      <h4 className="pb-title">{title}</h4>
      {rows.map((row) => (
        <div key={row.label} className={`row${row.muted ? ' muted' : ''}${row.deduction ? ' deduction' : ''}`}>
          <span>{row.label}</span>
          <span className="amount money">{row.amount}</span>
        </div>
      ))}
      <hr />
      <div className="row total">
        <span>{total.label}</span>
        <span className="amount money">{total.amount}</span>
      </div>
      {note && <p className="price-note">{note}</p>}
    </div>
  );
}
