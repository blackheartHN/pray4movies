import { useEffect, useState } from 'react'
import { Link, Route, Routes, useParams } from 'react-router-dom'
import './App.css'

const API_BASE_URL = 'http://localhost:5180'
const genres = ['Action', 'Drama', 'Comedy', 'Sci-fi', 'Thriller', 'Fantasy']

function HomePage() {
  const [movies, setMovies] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/movies/latest?page=1`)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to load movies')
        }
        return response.json()
      })
      .then((data) => {
        setMovies(data)
        setIsLoading(false)
      })
      .catch((error) => {
        console.error('Movie fetch failed:', error)
        setMovies([])
        setIsLoading(false)
      })
  }, [])

  if (isLoading) {
    return (
      <div className="app-shell">
        <header className="topbar">
          <div className="brand-wrap">
            <div className="brand-mark">P</div>
            <span>PRAY4MOVIES</span>
          </div>
        </header>
        <main className="page-content">
          <div style={{ padding: '3rem 1.5rem', color: '#d7d9ee', fontSize: '1.1rem' }}>
            Loading movies...
          </div>
        </main>
      </div>
    )
  }

  const displayedMovies = movies.length > 0 ? movies : []

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-wrap">
          <div className="brand-mark">P</div>
          <span>PRAY4MOVIES</span>
        </div>

        <nav className="nav">
          <Link to="/">Home</Link>
          <Link to="/">Movies</Link>
          <Link to="/">Series</Link>
          <Link to="/">New & Popular</Link>
        </nav>

        <div className="topbar-actions">
          <button className="ghost-btn">Search</button>
          <button className="primary-btn">Sign In</button>
        </div>
      </header>

      <main className="page-content">
        {displayedMovies.length > 0 && (
          <section className="hero-panel">
            <div className="hero-copy">
              <span className="eyebrow">Trending now</span>
              <h1>{displayedMovies[0].title}</h1>
              <p>{displayedMovies[0].description}</p>

              <div className="meta-row">
                <span>{displayedMovies[0].genre}</span>
                <span>{displayedMovies[0].year}</span>
                <span>{displayedMovies[0].length}</span>
                <span>{displayedMovies[0].rating}</span>
              </div>

              <div className="cta-row">
                <Link to={`/watch/${displayedMovies[0].slug}`} className="primary-btn large">
                  Watch now
                </Link>
                <Link to={`/movie/${displayedMovies[0].slug}`} className="ghost-btn large">
                  More info
                </Link>
              </div>
            </div>

            <div className="hero-poster" style={{ backgroundImage: `url(${displayedMovies[0].image})` }}>
              <div className="poster-badge">Top 10</div>
            </div>
          </section>
        )}

        <section className="section-block">
          <div className="section-head">
            <h2>Popular genres</h2>
            <Link to="/">View all</Link>
          </div>

          <div className="genre-row">
            {genres.map((genre) => (
              <button key={genre} className="genre-pill" type="button">
                {genre}
              </button>
            ))}
          </div>
        </section>

        {displayedMovies.length === 0 ? (
          <section className="section-block">
            <div className="section-head">
              <h2>Continue watching</h2>
            </div>
            <div style={{ color: '#d7d9ee', padding: '1rem 0' }}>No movies available right now.</div>
          </section>
        ) : (
          <section className="section-block">
            <div className="section-head">
              <h2>Continue watching</h2>
              <Link to="/">Refresh</Link>
            </div>

            <div className="movie-grid">
              {displayedMovies.map((movie) => (
                <article key={movie.id} className="movie-card">
                  <Link to={`/movie/${movie.slug}`} className="movie-link">
                    <div
                      className="movie-poster"
                      style={{ backgroundImage: `url(${movie.image || movie.posterUrl})` }}
                    >
                      <div className="movie-overlay">
                        <span className="movie-genre">{movie.genre}</span>
                        <button className="play-button" type="button" aria-label={`Play ${movie.title}`}>
                          ▶
                        </button>
                      </div>
                    </div>
                  </Link>
                  <div className="movie-info">
                    <div className="movie-topline">
                      <h3>{movie.title}</h3>
                      <span>{movie.rating}</span>
                    </div>
                    <div className="movie-meta">
                      <span>{movie.year}</span>
                      <span>{movie.length}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

function MovieDetailPage() {
  const { movieSlug } = useParams()
  const [movie, setMovie] = useState(null)
  const [detailError, setDetailError] = useState('')

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/movies/${movieSlug}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Movie not found')
        }
        return response.json()
      })
      .then((data) => setMovie(data))
      .catch(() => {
        setDetailError('Failed to load movie details')
        setMovie(null)
      })
  }, [movieSlug])

  if (detailError) {
    return <div className="detail-shell">{detailError}</div>
  }

  if (!movie) {
    return <div className="detail-shell">Loading...</div>
  }

  return (
    <div className="detail-shell">
      <header className="topbar detail-topbar">
        <Link to="/" className="brand-wrap detail-brand">
          <div className="brand-mark">P</div>
          <span>PRAY4MOVIES</span>
        </Link>

        <nav className="nav">
          <Link to="/">Home</Link>
          <Link to="/">Movies</Link>
          <Link to="/">Series</Link>
        </nav>
      </header>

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
              <Link to={`/watch/${movie.slug}`} className="primary-btn large">
                Watch now
              </Link>
              <a href={movie.trailerUrl || 'https://www.youtube.com'} target="_blank" rel="noreferrer" className="ghost-btn large">
                Watch trailer
              </a>
            </div>
          </div>
        </section>

        <section className="detail-content">
          <div className="detail-panel">
            <h2>Cast</h2>
            <div className="cast-grid">
              {(movie.cast || []).map((person) => (
                <div key={person} className="cast-pill">
                  {person}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

function WatchPage() {
  const { movieSlug } = useParams()
  const [movie, setMovie] = useState(null)
  const [selectedEpisode, setSelectedEpisode] = useState(null)
  const [watchError, setWatchError] = useState('')

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/movies/${movieSlug}`)
      .then((response) => {
        if (!response.ok) throw new Error('Movie not found')
        return response.json()
      })
      .then((data) => {
        setMovie(data)
        const firstEpisode = data.servers?.[0]?.episodes?.[0] ?? null
        setSelectedEpisode(firstEpisode)
      })
      .catch(() => {
        setMovie(null)
        setWatchError('Failed to load movie details')
      })
  }, [movieSlug])

  if (watchError) {
    return <div className="watch-shell"><div className="watch-status">{watchError}</div></div>
  }

  if (!movie) {
    return <div className="watch-shell"><div className="watch-status">Loading player...</div></div>
  }

  return (
    <div className="watch-shell">
      <header className="topbar detail-topbar">
        <Link to="/" className="brand-wrap detail-brand">
          <div className="brand-mark">P</div>
          <span>PRAY4MOVIES</span>
        </Link>
      </header>

      <main className="watch-page">
        <div className="watch-heading">
          <div>
            <span className="eyebrow">Now playing</span>
            <h1>{movie.title}</h1>
          </div>
          <Link to={`/movie/${movieSlug}`} className="ghost-btn">Back to details</Link>
        </div>

        {selectedEpisode?.embedUrl ? (
          <div className="video-frame">
            <iframe
              src={selectedEpisode.embedUrl}
              title={`${movie.title} - ${selectedEpisode.name}`}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="watch-status">No playable episode is available.</div>
        )}

        {(movie.servers?.length ?? 0) > 0 && (
          <section className="episode-panel">
            {movie.servers.map((server) => (
              <div key={server.name} className="episode-server">
                <h2>{server.name}</h2>
                <div className="episode-grid">
                  {server.episodes.map((episode) => (
                    <button
                      key={`${server.name}-${episode.slug}`}
                      type="button"
                      className={`episode-button ${selectedEpisode?.slug === episode.slug ? 'active' : ''}`}
                      onClick={() => setSelectedEpisode(episode)}
                    >
                      {episode.name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/movie/:movieSlug" element={<MovieDetailPage />} />
      <Route path="/watch/:movieSlug" element={<WatchPage />} />
    </Routes>
  )
}

export default App
