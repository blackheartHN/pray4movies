import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import MovieCard from '../components/MovieCard'
import SiteHeader from '../components/SiteHeader'
import { searchMovies } from '../services/movieApi'
import './SearchResultsPage.css'

export default function SearchResultsPage() {
  const [searchParams] = useSearchParams()
  const keyword = (searchParams.get('q') || '').trim()
  const [results, setResults] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!keyword) {
      setResults([])
      setIsLoading(false)
      return
    }

    const controller = new AbortController()
    setIsLoading(true)

    searchMovies(keyword, 1, 24, controller.signal)
      .then(setResults)
      .catch((error) => {
        if (error.name !== 'AbortError') setResults([])
      })
      .finally(() => setIsLoading(false))

    return () => controller.abort()
  }, [keyword])

  return (
    <div className="app-shell">
      <SiteHeader />
      <main className="page-content">
        <section className="section-block">
          <div className="section-head">
            <h1>Search results</h1>
            {keyword && <span>“{keyword}”</span>}
          </div>

          {isLoading ? (
            <div className="search-status">Searching...</div>
          ) : results.length === 0 ? (
            <div className="search-status">No movies found for “{keyword}”.</div>
          ) : (
            <div className="movie-grid">
              {results.map((movie) => <MovieCard key={movie.id} movie={movie} />)}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
