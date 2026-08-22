'use client';

import { useMemo, useState } from 'react';

export interface DatePickerProps {
  value?: Date;
  onChange?: (date: Date) => void;
  holidays?: Set<string>; // 'YYYY-MM-DD'
}

const DOW = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function toKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** §6.2.4 DatePicker — `.datepicker` (vendor holiday marking, REQ-ORD-26). */
export function DatePicker({ value, onChange, holidays }: DatePickerProps) {
  const [cursor, setCursor] = useState(() => value ?? new Date());
  const selectedKey = value ? toKey(value) : undefined;

  const days = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { date: Date; muted: boolean }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ date: new Date(year, month, i - startOffset + 1), muted: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ date: new Date(year, month, d), muted: false });
    }
    return cells;
  }, [cursor]);

  return (
    <div className="datepicker">
      <div className="datepicker-head">
        <button
          type="button"
          className="datepicker-nav"
          aria-label="Bulan sebelumnya"
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
        >
          &larr;
        </button>
        <span>
          {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
        </span>
        <button
          type="button"
          className="datepicker-nav"
          aria-label="Bulan berikutnya"
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
        >
          &rarr;
        </button>
      </div>
      <div className="datepicker-grid">
        {DOW.map((d) => (
          <div className="dow" key={d}>
            {d}
          </div>
        ))}
        {days.map(({ date, muted }) => {
          const key = toKey(date);
          const isHoliday = holidays?.has(key);
          const isSelected = key === selectedKey;
          const cls = ['day', muted && 'is-muted', isSelected && 'is-selected', isHoliday && !isSelected && 'is-holiday']
            .filter(Boolean)
            .join(' ');
          return (
            <button
              key={key}
              type="button"
              className={cls}
              disabled={muted}
              aria-pressed={isSelected}
              onClick={() => onChange?.(date)}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
      <div className="datepicker-legend">
        <span>
          <span className="dot" style={{ background: 'var(--color-warning)' }} /> Hari libur
        </span>
        <span>
          <span className="dot" style={{ background: 'var(--color-primary)' }} /> Dipilih
        </span>
      </div>
    </div>
  );
}
