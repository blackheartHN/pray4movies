import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import CategoryMovieCard from '../components/CategoryMovieCard'
import SiteHeader from '../components/SiteHeader'
import { searchMovies } from '../services/movieApi'
import './CategoryPage.css'

export default function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const keyword = (searchParams.get('q') || '').trim()
  const requestedPage = Math.max(1, Number(searchParams.get('page')) || 1)
  const [results, setResults] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    if (!keyword) {
      setResults([])
      setIsLoading(false)
      return undefined
    }

    const controller = new AbortController()
    setIsLoading(true)
    setHasError(false)
    searchMovies(keyword, requestedPage, 24, controller.signal)
      .then(setResults)
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setResults([])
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
    <div className="app-shell">
      <SiteHeader />
      <main className="page-content category-page">
        <section className="section-block">
          <div className="section-head category-heading">
            <div>
              <Link className="category-back-link" to="/">‹ Home</Link>
              <h1>Search results</h1>
              <p>{keyword ? `Results for “${keyword}”` : 'Search for a film by title'}</p>
            </div>
            <span className="category-tag">SEARCH</span>
          </div>

          {isLoading ? <div className="search-status">Searching...</div>
            : hasError ? <div className="search-status">Could not search movies. Please try again.</div>
              : results.length === 0 ? <div className="search-status">No movies found for “{keyword}”.</div>
                : <>
                  <div className="category-movie-grid">
                    {results.map((movie) => <CategoryMovieCard key={movie.id} movie={movie} />)}
                  </div>
                  {(requestedPage > 1 || results.length === 24) && (
                    <nav className="category-pagination" aria-label="Search result pages">
                      <button className="category-page-arrow" type="button" aria-label="Previous page" disabled={requestedPage <= 1} onClick={() => goToPage(requestedPage - 1)}>←</button>
                      <button className="category-page-number active" type="button" aria-current="page" disabled>{requestedPage}</button>
                      <button className="category-page-arrow" type="button" aria-label="Next page" disabled={results.length < 24} onClick={() => goToPage(requestedPage + 1)}>→</button>
                    </nav>
                  )}
                </>}
        </section>
      </main>
    </div>
  )
}
