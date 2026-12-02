import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import CatalogPage from '../components/CatalogPage'
import { getCategories, getMoviesByCategory } from '../services/movieApi'

function readableSlug(slug) {
  return decodeURIComponent(slug || '')
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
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
  }, [categorySlug, requestedPage])

  const category = useMemo(
    () => categories.find((item) => item.slug === categorySlug),
    [categories, categorySlug],
  )
  const title = category?.name || readableSlug(categorySlug)

  function goToPage(page) {
    const next = new URLSearchParams(searchParams)
    if (page <= 1) next.delete('page')
    else next.set('page', String(page))
    setSearchParams(next)
  }

  return (
    <CatalogPage
      title={title}
      description="Phim thuộc thể loại này"
      tag="THỂ LOẠI"
      result={result}
      requestedPage={requestedPage}
      isLoading={isLoading}
      hasError={hasError}
      loadingText={`Đang tải phim ${title}...`}
      errorText="Không thể tải phim thuộc thể loại này. Vui lòng thử lại."
      emptyText="Không tìm thấy phim thuộc thể loại này."
      paginationLabel="Trang thể loại"
      onPageChange={goToPage}
    />
  )
}
