import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import CatalogPage from '../components/CatalogPage'
import { getCountries, getMoviesByCountry } from '../services/movieApi'

function readableSlug(slug) {
  return decodeURIComponent(slug || '')
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export default function CountryPage() {
  const { countrySlug = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedPage = Math.floor(Math.max(1, Number(searchParams.get('page')) || 1))
  const [countries, setCountries] = useState([])
  const [result, setResult] = useState({ items: [], totalItems: 0, currentPage: requestedPage, totalPages: 1 })
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getCountries(controller.signal)
      .then(setCountries)
      .catch((error) => {
        if (error.name !== 'AbortError') setCountries([])
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setIsLoading(true)
    setHasError(false)
    getMoviesByCountry(countrySlug, requestedPage, controller.signal)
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
  }, [countrySlug, requestedPage])

  const country = useMemo(
    () => countries.find((item) => item.slug === countrySlug),
    [countries, countrySlug],
  )
  const title = country?.name || readableSlug(countrySlug)

  function goToPage(page) {
    const next = new URLSearchParams(searchParams)
    if (page <= 1) next.delete('page')
    else next.set('page', String(page))
    setSearchParams(next)
  }

  return (
    <CatalogPage
      title={title}
      description="Phim từ quốc gia này"
      tag="QUỐC GIA"
      result={result}
      requestedPage={requestedPage}
      isLoading={isLoading}
      hasError={hasError}
      loadingText={`Đang tải phim từ ${title}...`}
      errorText="Không thể tải phim từ quốc gia này. Vui lòng thử lại."
      emptyText="Không tìm thấy phim từ quốc gia này."
      paginationLabel="Trang quốc gia"
      onPageChange={goToPage}
    />
  )
}
