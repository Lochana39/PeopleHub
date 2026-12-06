import { ChevronLeft, ChevronRight } from 'lucide-react';

// Up to five page numbers around the current page.
function pageWindow(page, totalPages) {
  const length = Math.min(5, totalPages);
  const start = Math.max(0, Math.min(page - 2, totalPages - length));
  return Array.from({ length }, (_, index) => start + index);
}

/** `page` is 0-based, like the backend. */
export default function Pagination({
  page,
  size,
  totalElements,
  totalPages,
  onPageChange,
  onSizeChange,
  sizes = [10, 20, 50],
}) {
  if (!totalElements) return null;

  const first = page * size + 1;
  const last = Math.min((page + 1) * size, totalElements);

  return (
    <div className="pagination">
      <div className="pagination-info">
        Showing <strong>{first}–{last}</strong> of <strong>{totalElements}</strong>
      </div>

      <div className="pagination-controls">
        {onSizeChange && (
          <label className="pagination-size">
            Rows per page
            <select
              className="input"
              value={size}
              onChange={(event) => onSizeChange(Number(event.target.value))}
            >
              {sizes.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        )}

        <nav className="pagination-pages" aria-label="Pagination">
          <button
            type="button"
            className="page-btn"
            onClick={() => onPageChange(page - 1)}
            disabled={page === 0}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} />
          </button>

          {pageWindow(page, totalPages).map((number) => (
            <button
              key={number}
              type="button"
              className={`page-btn ${number === page ? 'is-active' : ''}`}
              onClick={() => onPageChange(number)}
              aria-current={number === page ? 'page' : undefined}
            >
              {number + 1}
            </button>
          ))}

          <button
            type="button"
            className="page-btn"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages - 1}
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>
        </nav>
      </div>
    </div>
  );
}