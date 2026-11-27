import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import { getMovieDetail } from '../services/movieApi'

export default function MovieDetailPage() {
  const { movieSlug } = useParams()
  const [movie, setMovie] = useState(null)
  const [detailError, setDetailError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setMovie(null)
    setDetailError('')

    getMovieDetail(movieSlug, controller.signal)
      .then(setMovie)
      .catch((error) => {
        if (error.name !== 'AbortError') setDetailError('Failed to load movie details')
      })

    return () => controller.abort()
  }, [movieSlug])

  if (detailError) {
    return <div className="detail-shell"><SiteHeader compact /><div className="search-status">{detailError}</div></div>
  }

  if (!movie) return <div className="detail-shell"><SiteHeader compact /><div className="search-status">Loading...</div></div>

  return (
    <div className="detail-shell">
      <SiteHeader compact />
      <main className="movie-detail-page">
        <section
          className="detail-hero"
          style={{
            backgroundImage: `linear-gradient(90deg, rgba(9,9,15,0.92), rgba(9,9,15,0.4)), url(${movie.image || movie.posterUrl})`,
          }}
        >
          <div className="detail-hero-content">
            <span className="eyebrow">Now streaming</span>
            <h1>{movie.title}</h1>
            <div className="meta-row">
              <span>{movie.year}</span>
              <span>{movie.genre}</span>
              <span>{movie.length}</span>
              <span>{movie.rating}</span>
            </div>
            <p>{movie.description}</p>

            <div className="cta-row">
              <Link to={`/watch/${movie.slug}`} className="primary-btn large">Watch now</Link>
              {movie.trailerUrl && (
                <a href={movie.trailerUrl} target="_blank" rel="noreferrer" className="ghost-btn large">
                  Watch trailer
                </a>
              )}
            </div>
          </div>
        </section>

        <section className="detail-content">
          <div className="detail-panel">
            <h2>Cast</h2>
            <div className="cast-grid">
              {(movie.cast || []).map((person) => <div key={person} className="cast-pill">{person}</div>)}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
