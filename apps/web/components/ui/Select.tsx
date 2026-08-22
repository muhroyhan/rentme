import { type SelectHTMLAttributes, forwardRef } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
}

/** §6.2.4 Select — `.field` / `.select`. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, id, className = '', options, ...rest },
  ref,
) {
  const selectId = id ?? rest.name;
  return (
    <div className="field">
      {label && <label htmlFor={selectId}>{label}</label>}
      <select ref={ref} id={selectId} className={`select ${className}`.trim()} aria-invalid={Boolean(error)} {...rest}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {hint && !error && <p className="hint">{hint}</p>}
      {error && <p className="error-text">{error}</p>}
    </div>
  );
});
