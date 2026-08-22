export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** §6.2.4 Pagination — `.pagination`. */
export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  return (
    <nav className="pagination" aria-label="Navigasi halaman">
      <button
        type="button"
        className={page <= 1 ? 'disabled' : ''}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label="Halaman sebelumnya"
      >
        &larr;
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          className={p === page ? 'current' : ''}
          aria-current={p === page ? 'page' : undefined}
          onClick={() => onPageChange(p)}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        className={page >= totalPages ? 'disabled' : ''}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label="Halaman berikutnya"
      >
        &rarr;
      </button>
    </nav>
  );
}
