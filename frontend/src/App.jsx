import { useEffect, useState } from 'react'
import { Link, Route, Routes, useParams } from 'react-router-dom'
import './App.css'

const API_BASE_URL = 'http://localhost:5180'

const fallbackMovies = [
  {
    id: 'the-last-frontier',
    slug: 'the-last-frontier',
    title: 'The Last Frontier',
    year: '2025',
    rating: '8.9',
    length: '2h 18m',
    genre: 'Sci-fi',
    image:
      'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=900&q=80',
    description:
      'A rogue pilot and a disgraced scientist race across a frozen frontier to stop a weapon that can erase entire cities from the map.',
    cast: ['Maya Chen', 'Julian Price', 'Ava Stone', 'Rafael Cruz'],
    trailerUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  },
  {
    id: 'night-signal',
    slug: 'night-signal',
    title: 'Night Signal',
    year: '2024',
    rating: '8.4',
    length: '1h 52m',
    genre: 'Thriller',
    image:
      'https://images.unsplash.com/photo-1513106580091-1d82408b8cd6?auto=format&fit=crop&w=900&q=80',
    description:
      'When a citywide signal failure leaves a journalist and a radio host chasing a pattern that predicts disasters before they happen, they uncover a cover-up at the core of the network.',
    cast: ['Leah Brooks', 'Ibrahim Shah', 'Sofia Neri', 'Lucas Hart'],
    trailerUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  },
  {
    id: 'crimson-echo',
    slug: 'crimson-echo',
    title: 'Crimson Echo',
    year: '2023',
    rating: '9.1',
    length: '2h 06m',
    genre: 'Action',
    image:
      'https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?auto=format&fit=crop&w=900&q=80',
    description:
      'A retired operative returns to the city he once protected when a violent rebel faction begins stealing memory patterns from the state archive.',
    cast: ['Nina Flores', 'Oscar Bell', 'Tara Quinn', 'Dante Moss'],
    trailerUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  },
  {
    id: 'midnight-circuit',
    slug: 'midnight-circuit',
    title: 'Midnight Circuit',
    year: '2025',
    rating: '8.7',
    length: '1h 43m',
    genre: 'Drama',
    image:
      'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80',
    description:
      'A gifted engineer reconnects with her childhood friend after a blackout exposes a hidden power grid built beneath the city by a forgotten generation.',
    cast: ['Hannah Cole', 'Theo West', 'Lena Ortiz', 'Kai Martin'],
    trailerUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
  },
]

const genres = ['Action', 'Drama', 'Comedy', 'Sci-fi', 'Thriller', 'Fantasy']

function HomePage() {
  const [movies, setMovies] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/movies`)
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
                <Link to={`/movie/${displayedMovies[0].id}`} className="primary-btn large">
                  Watch now
                </Link>
                <Link to={`/movie/${displayedMovies[0].id}`} className="ghost-btn large">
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
                  <Link to={`/movie/${movie.id}`} className="movie-link">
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
  const { movieId } = useParams()
  const [movie, setMovie] = useState(null)

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/movies/${movieId}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Movie not found')
        }
        return response.json()
      })
      .then((data) => setMovie(data))
      .catch(() => {
        const fallbackMovie = fallbackMovies.find(
          (item) => item.id === movieId || item.slug === movieId,
        )
        setMovie(fallbackMovie ?? fallbackMovies[0])
      })
  }, [movieId])

  if (!movie) {
    return <div className="detail-shell">Loading...</div>
  }

  const similarMovies = fallbackMovies.filter((item) => item.id !== movie.id).slice(0, 3)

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
              <a href={movie.trailerUrl || 'https://www.youtube.com'} target="_blank" rel="noreferrer" className="primary-btn large">
                Watch trailer
              </a>
              <button className="ghost-btn large" type="button">
                Add to list
              </button>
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

          <div className="detail-panel">
            <h2>Similar movies</h2>
            <div className="similar-list">
              {similarMovies.map((item) => (
                <Link key={item.id} to={`/movie/${item.id}`} className="similar-item">
                  <img src={item.image} alt={item.title} />
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.genre}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/movie/:movieId" element={<MovieDetailPage />} />
    </Routes>
  )
}

export default App
