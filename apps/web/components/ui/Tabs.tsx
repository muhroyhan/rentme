'use client';

import { useId, useState, type ReactNode } from 'react';

export interface TabItem {
  key: string;
  label: string;
  count?: number;
  panel: ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  defaultKey?: string;
}

/**
 * §6.2.4 Tabs — reimplemented with React state instead of the prototype's
 * radio + CSS-sibling trick (`docs/design/README.md` "Keputusan teknis
 * prototipe" #1). Visual classes (`.tabs`, `.tab-panel`, `.tab-count`) match
 * the prototype exactly.
 */
export function Tabs({ items, defaultKey }: TabsProps) {
  const [active, setActive] = useState(defaultKey ?? items[0]?.key);
  const baseId = useId();

  return (
    <div>
      <div className="tabs" role="tablist">
        {items.map((item) => (
          <label
            key={item.key}
            role="tab"
            aria-selected={active === item.key}
            tabIndex={0}
            htmlFor={`${baseId}-${item.key}`}
            style={active === item.key ? { color: 'var(--color-primary)', borderBottomColor: 'var(--color-primary)' } : undefined}
            onClick={() => setActive(item.key)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setActive(item.key);
              }
            }}
          >
            <input
              className="tab-radio"
              type="radio"
              id={`${baseId}-${item.key}`}
              checked={active === item.key}
              onChange={() => setActive(item.key)}
            />
            {item.label} {item.count !== undefined && <span className="tab-count">{item.count}</span>}
          </label>
        ))}
      </div>
      <div className="tab-panels">
        {items.map((item) => (
          <div className="tab-panel" key={item.key} style={{ display: active === item.key ? 'block' : 'none' }}>
            {item.panel}
          </div>
        ))}
      </div>
    </div>
  );
}
