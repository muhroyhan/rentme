import { type ButtonHTMLAttributes, forwardRef } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
}

/** §6.2.4 Button — `.btn` + `.btn-primary/-secondary/-ghost/-danger` + `.btn-sm/-lg`. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', block = false, className = '', ...rest },
  ref,
) {
  const sizeClass = size === 'sm' ? ' btn-sm' : size === 'lg' ? ' btn-lg' : '';
  const blockClass = block ? ' btn-block' : '';
  return (
    <button ref={ref} className={`btn btn-${variant}${sizeClass}${blockClass} ${className}`.trim()} {...rest} />
  );
});
