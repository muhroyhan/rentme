import { type ReactNode, type TableHTMLAttributes } from 'react';

export interface TableProps extends TableHTMLAttributes<HTMLTableElement> {
  children: ReactNode;
}

/** §6.2.4 Table — `.table-wrap` + `table.table`. Numeric/ledger lists always use this (rule P8). */
export function Table({ children, className = '', ...rest }: TableProps) {
  return (
    <div className="table-wrap">
      <table className={`table ${className}`.trim()} {...rest}>
        {children}
      </table>
    </div>
  );
}
