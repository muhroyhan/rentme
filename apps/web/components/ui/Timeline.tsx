export interface TimelineEntry {
  title: string;
  meta?: string;
  note?: string;
  tone?: 'complete' | 'current' | 'warning' | 'negative';
}

/** §6.2.4 Timeline — full order status history, `.timeline` (REQ-ORD-19). */
export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ol className="timeline">
      {entries.map((entry, i) => (
        <li key={i} className={entry.tone ? `is-${entry.tone}` : ''}>
          <div className="t-title">{entry.title}</div>
          {entry.meta && <div className="t-meta">{entry.meta}</div>}
          {entry.note && <div className="t-note">{entry.note}</div>}
        </li>
      ))}
    </ol>
  );
}
