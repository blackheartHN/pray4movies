import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import CatalogPage from '../components/CatalogPage'
import { searchMovies } from '../services/movieApi'

const emptyResult = (page) => ({ items: [], totalItems: 0, currentPage: page, totalPages: 1 })

export default function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const keyword = (searchParams.get('q') || '').trim()
  const requestedPage = Math.floor(Math.max(1, Number(searchParams.get('page')) || 1))
  const [result, setResult] = useState(emptyResult(requestedPage))
  const [isLoading, setIsLoading] = useState(Boolean(keyword))
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    if (!keyword) {
      setResult(emptyResult(requestedPage))
      setIsLoading(false)
      setHasError(false)
      return undefined
    }

    const controller = new AbortController()
    setIsLoading(true)
    setHasError(false)

    searchMovies(keyword, requestedPage, 24, controller.signal)
      .then(setResult)
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setResult(emptyResult(requestedPage))
          setHasError(true)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [keyword, requestedPage])

  function goToPage(page) {
    const next = new URLSearchParams(searchParams)
    if (page <= 1) next.delete('page')
    else next.set('page', String(page))
    setSearchParams(next)
  }

  return (
    <CatalogPage
      title="Kết quả tìm kiếm"
      description="Tìm phim theo tên"
      subtitle={keyword ? `Kết quả cho “${keyword}”` : 'Tìm phim theo tên hoặc thể loại.'}
      tag="TÌM KIẾM"
      result={result}
      requestedPage={requestedPage}
      isLoading={isLoading}
      hasError={hasError}
      loadingText={`Đang tìm phim “${keyword}”...`}
      errorText="Không thể tìm kiếm phim. Vui lòng thử lại."
      emptyText={keyword ? `Không tìm thấy phim cho “${keyword}”.` : 'Nhập từ khóa vào ô tìm kiếm để bắt đầu.'}
      paginationLabel="Trang kết quả tìm kiếm"
      onPageChange={goToPage}
    />
  )
}
