import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import { getMovieDetail } from '../services/movieApi'
import './MovieDetailPage.css'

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
            backgroundImage: `url(${movie.posterUrl || movie.image})`,
          }}
        >
          <div className="detail-hero-overlay" />
          <div className="detail-hero-content">
            <span className="eyebrow">Now streaming</span>
            <h1>{movie.title}</h1>
            {movie.originName && movie.originName !== movie.title && (
              <p className="detail-origin-name">{movie.originName}</p>
            )}

            <div className="meta-row detail-meta">
              <span>{movie.year}</span>
              <span>{movie.genre}</span>
              <span>{movie.length}</span>
              <span>★ {movie.rating}</span>
            </div>

            <p className="detail-description">{movie.description}</p>

            <div className="cta-row">
              <Link to={`/watch/${movie.slug}`} className="primary-btn large">
                <span aria-hidden="true">▶</span> Watch now
              </Link>
              {movie.trailerUrl && (
                <a href={movie.trailerUrl} target="_blank" rel="noreferrer" className="ghost-btn large">
                  <span aria-hidden="true">ⓘ</span> Watch trailer
                </a>
              )}
            </div>
          </div>
        </section>

        <section className="detail-content">
          <aside className="detail-sidebar">
            <div className="detail-poster" style={{ backgroundImage: `url(${movie.posterUrl || movie.image})` }} />
            <div className="detail-sidebar-card">
              <span className="detail-label">Status</span>
              <strong>{movie.length}</strong>
            </div>
            <div className="detail-sidebar-card">
              <span className="detail-label">Episodes</span>
              <strong>{movie.servers?.reduce((total, server) => total + server.episodes.length, 0) || 0}</strong>
            </div>
          </aside>

          <div className="detail-main">
            <section className="detail-panel">
              <div className="detail-section-heading">
                <h2>Overview</h2>
              </div>
              <p className="detail-overview">{movie.description}</p>

              <div className="detail-facts">
                <div><span>Genre</span><strong>{movie.genre}</strong></div>
                <div><span>Release</span><strong>{movie.year}</strong></div>
                <div><span>Quality</span><strong>{movie.length}</strong></div>
                <div><span>Rating</span><strong>{movie.rating}</strong></div>
              </div>
            </section>

            <section className="detail-panel">
              <div className="detail-section-heading">
                <h2>Available episodes</h2>
                <span>{movie.servers?.length || 0} server{movie.servers?.length === 1 ? '' : 's'}</span>
              </div>

              {(movie.servers?.length ?? 0) > 0 ? (
                <div className="detail-server-list">
                  {movie.servers.map((server) => (
                    <div key={server.name} className="detail-server-card">
                      <div>
                        <span className="detail-label">Server</span>
                        <strong>{server.name}</strong>
                      </div>
                      <span>{server.episodes.length} episode{server.episodes.length === 1 ? '' : 's'}</span>
                      <Link to={`/watch/${movie.slug}`} className="episode-open-button">Select episode</Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="detail-empty">Episode information is not available yet.</div>
              )}
            </section>

            <section className="detail-panel">
              <div className="detail-section-heading">
                <h2>Cast</h2>
              </div>
              {(movie.cast || []).length > 0 ? (
                <div className="cast-grid">
                  {movie.cast.map((person) => (
                    <div key={person} className="cast-card">
                      <div className="cast-avatar">{person.charAt(0).toUpperCase()}</div>
                      <strong>{person}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="detail-empty">Cast information is not available yet.</div>
              )}
            </section>
          </div>
        </section>
      </main>
    </div>
  )
}
