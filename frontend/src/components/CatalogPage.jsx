import { Link } from 'react-router-dom'
import CategoryMovieCard from './CategoryMovieCard'
import SiteHeader from './SiteHeader'
import '../pages/CategoryPage.css'

function getPaginationItems(currentPage, totalPages) {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1)
  if (currentPage <= 4) return [1, 2, 3, 4, 'ellipsis', totalPages]
  if (currentPage >= totalPages - 3) return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages]
}

export default function CatalogPage({
  title,
  description,
  subtitle,
  tag,
  result,
  requestedPage,
  isLoading,
  hasError,
  loadingText,
  errorText,
  emptyText,
  paginationLabel,
  onPageChange,
}) {
  const totalPages = Math.max(1, result.totalPages || 1)
  const paginationItems = getPaginationItems(requestedPage, totalPages)

  return (
    <div className="app-shell">
      <SiteHeader />
      <main className="page-content category-page">
        <section className="section-block">
          <div className="section-head category-heading">
            <div>
              <Link className="category-back-link" to="/">‹ Trang chủ</Link>
              <h1>{title}</h1>
              <p>{subtitle ?? (result.totalItems > 0 ? `${result.totalItems} phim` : description)}</p>
            </div>
            <span className="category-tag">{tag}</span>
          </div>

          {isLoading ? (
            <div className="search-status">{loadingText}</div>
          ) : hasError ? (
            <div className="search-status">{errorText}</div>
          ) : result.items.length === 0 ? (
            <div className="search-status">{emptyText}</div>
          ) : (
            <>
              <div className="category-movie-grid">
                {result.items.map((movie) => <CategoryMovieCard key={movie.id} movie={movie} />)}
              </div>
              {totalPages > 1 && (
                <nav className="category-pagination" aria-label={paginationLabel}>
                  <button
                    className="category-page-arrow"
                    type="button"
                    aria-label="Trang trước"
                    disabled={requestedPage <= 1}
                    onClick={() => onPageChange(requestedPage - 1)}
                  >
                    <span aria-hidden="true">←</span>
                  </button>
                  <div className="category-page-numbers">
                    {paginationItems.map((item, index) => item === 'ellipsis' ? (
                      <span className="category-page-ellipsis" key={`ellipsis-${index}`} aria-hidden="true">…</span>
                    ) : (
                      <button
                        className={`category-page-number${item === requestedPage ? ' active' : ''}`}
                        type="button"
                        key={item}
                        aria-label={`Trang ${item}`}
                        aria-current={item === requestedPage ? 'page' : undefined}
                        onClick={() => onPageChange(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                  <button
                    className="category-page-arrow"
                    type="button"
                    aria-label="Trang tiếp theo"
                    disabled={requestedPage >= totalPages}
                    onClick={() => onPageChange(requestedPage + 1)}
                  >
                    <span aria-hidden="true">→</span>
                  </button>
                </nav>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  )
}
