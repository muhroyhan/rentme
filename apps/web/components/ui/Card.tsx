import { type HTMLAttributes } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  clickable?: boolean;
  flush?: boolean;
}

/** §6.2.4 Card — `.card` (+ `.card-clickable` / `.card-flush`). */
export function Card({ clickable = false, flush = false, className = '', ...rest }: CardProps) {
  const classes = ['card', clickable && 'card-clickable', flush && 'card-flush', className]
    .filter(Boolean)
    .join(' ');
  return <div className={classes} {...rest} />;
}
