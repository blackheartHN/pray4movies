import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import CategoryMovieCard from '../components/CategoryMovieCard'
import SiteHeader from '../components/SiteHeader'
import { getCategories, getMoviesByCategory } from '../services/movieApi'
import './CategoryPage.css'

function readableSlug(slug) {
  return decodeURIComponent(slug || '')
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function getPaginationItems(currentPage, totalPages) {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1)
  if (currentPage <= 4) return [1, 2, 3, 4, 'ellipsis', totalPages]
  if (currentPage >= totalPages - 3) return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages]
}

export default function CategoryPage() {
  const { categorySlug = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedPage = Math.floor(Math.max(1, Number(searchParams.get('page')) || 1))
  const [categories, setCategories] = useState([])
  const [result, setResult] = useState({ items: [], totalItems: 0, currentPage: requestedPage, totalPages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getCategories(controller.signal)
      .then(setCategories)
      .catch((error) => {
        if (error.name !== 'AbortError') setCategories([])
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setIsLoading(true)
    setHasError(false)
    getMoviesByCategory(categorySlug, requestedPage, controller.signal)
      .then((data) => setResult(data))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setResult({ items: [], totalItems: 0, currentPage: requestedPage, totalPages: 1 })
          setHasError(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })
    return () => controller.abort()
  }, [categorySlug, requestedPage])

  const category = useMemo(
    () => categories.find((item) => item.slug === categorySlug),
    [categories, categorySlug],
  )
  const title = category?.name || readableSlug(categorySlug)
  const totalPages = Math.max(1, result.totalPages || 1)
  const paginationItems = getPaginationItems(requestedPage, totalPages)

  function goToPage(page) {
    const next = new URLSearchParams(searchParams)
    if (page <= 1) next.delete('page')
    else next.set('page', String(page))
    setSearchParams(next)
  }

  return (
    <div className="app-shell">
      <SiteHeader />
      <main className="page-content category-page">
        <section className="section-block">
          <div className="section-head category-heading">
            <div>
              <Link className="category-back-link" to="/">‹ Trang chủ</Link>
              <h1>{title}</h1>
              <p>{result.totalItems > 0 ? `${result.totalItems} phim` : 'Phim thuộc thể loại này'}</p>
            </div>
            <span className="category-tag">THỂ LOẠI</span>
          </div>

          {isLoading ? (
            <div className="search-status">Đang tải phim {title}...</div>
          ) : hasError ? (
            <div className="search-status">Không thể tải phim thuộc thể loại này. Vui lòng thử lại.</div>
          ) : result.items.length === 0 ? (
            <div className="search-status">Không tìm thấy phim thuộc thể loại này.</div>
          ) : (
            <>
              <div className="category-movie-grid">
                {result.items.map((movie) => <CategoryMovieCard key={movie.id} movie={movie} />)}
              </div>
              {totalPages > 1 && (
                <nav className="category-pagination" aria-label="Trang thể loại">
                  <button className="category-page-arrow" type="button" aria-label="Trang trước" disabled={requestedPage <= 1} onClick={() => goToPage(requestedPage - 1)}>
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
                        onClick={() => goToPage(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                  <button className="category-page-arrow" type="button" aria-label="Trang tiếp theo" disabled={requestedPage >= totalPages} onClick={() => goToPage(requestedPage + 1)}>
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
