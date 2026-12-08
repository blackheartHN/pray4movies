import { useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import CatalogPage from '../components/CatalogPage'
import SiteHeader from '../components/SiteHeader'
import { getAnimationMovies, getSeriesMovies, getSingleMovies, getTheaterMovies, getTvShows } from '../services/movieApi'

const movieTypes = {
  'phim-le': { title: 'Phim Lẻ', description: 'Phim điện ảnh', getMovies: getSingleMovies },
  'phim-bo': { title: 'Phim Bộ', description: 'Phim bộ và phim đang phát sóng', getMovies: getSeriesMovies },
  'tv-shows': { title: 'TV Shows', description: 'Chương trình truyền hình được tuyển chọn', getMovies: getTvShows },
  'hoat-hinh': { title: 'Hoạt Hình', description: 'Phim hoạt hình mới nhất', getMovies: getAnimationMovies },
  'phim-chieu-rap': { title: 'Phim Chiếu Rạp', description: 'Phim chiếu rạp mới nhất', getMovies: getTheaterMovies },
}

export default function MovieTypePage() {
  const { type = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedPage = Math.floor(Math.max(1, Number(searchParams.get('page')) || 1))
  const [result, setResult] = useState({ items: [], totalItems: 0, currentPage: requestedPage, totalPages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const movieType = movieTypes[type]

  useEffect(() => {
    if (!movieType) return undefined

    const controller = new AbortController()
    setIsLoading(true)
    setHasError(false)
    movieType.getMovies(requestedPage, controller.signal)
      .then(setResult)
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
  }, [movieType, requestedPage])

  function goToPage(page) {
    const next = new URLSearchParams(searchParams)
    if (page <= 1) next.delete('page')
    else next.set('page', String(page))
    setSearchParams(next)
  }

  if (!movieType) {
    return (
      <div className="app-shell">
        <SiteHeader />
        <main className="page-content category-page"><div className="search-status">Danh sách phim này hiện không khả dụng.</div></main>
      </div>
    )
  }

  return (
    <CatalogPage
      title={movieType.title}
      description={movieType.description}
      tag="PHIM"
      result={result}
      requestedPage={requestedPage}
      isLoading={isLoading}
      hasError={hasError}
      loadingText={`Đang tải ${movieType.title}...`}
      errorText="Không thể tải danh sách phim. Vui lòng thử lại."
      emptyText="Không tìm thấy phim."
      paginationLabel={`Trang ${movieType.title}`}
      onPageChange={goToPage}
    />
  )
}
