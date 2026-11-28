import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import MovieCard from '../components/MovieCard'
import SiteHeader from '../components/SiteHeader'
import { getLatestMovies } from '../services/movieApi'
import './HomePage.css'

const genres = ['Action', 'Drama', 'Comedy', 'Sci-fi', 'Thriller', 'Fantasy']

export default function HomePage() {
  const [movies, setMovies] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()

    getLatestMovies(1, controller.signal)
      .then((data) => setMovies(data))
      .catch((error) => {
        console.error('Movie fetch failed:', error)
        setMovies([])
      })
      .finally(() => setIsLoading(false))

    return () => controller.abort()
  }, [])

  if (isLoading) {
    return (
      <div className="app-shell">
        <SiteHeader />
        <main className="page-content">
          <div className="search-status">Loading movies...</div>
        </main>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <SiteHeader />
      <main className="page-content">
        {movies.length > 0 && (
          <section
            className="hero-panel"
            style={{ backgroundImage: `url(${movies[0].image || movies[0].posterUrl})` }}
          >
            <div className="hero-overlay" />
            <div className="hero-copy">
              <span className="eyebrow">Latest update</span>
              <h1>{movies[0].title}</h1>

              <div className="meta-row">
                <span>{movies[0].genre}</span>
                <span>{movies[0].year}</span>
                <span>{movies[0].length}</span>
                <span>★ {movies[0].rating}</span>
              </div>

              <p>{movies[0].description}</p>

              <div className="cta-row">
                <Link to={`/watch/${movies[0].slug}`} className="primary-btn large">
                  <span aria-hidden="true">▶</span> Watch now
                </Link>
                <Link to={`/movie/${movies[0].slug}`} className="ghost-btn large">
                  <span aria-hidden="true">ⓘ</span> More info
                </Link>
              </div>
            </div>

            <div className="poster-badge">New</div>
          </section>
        )}

        <section className="section-block">
          <div className="section-head">
            <h2>Popular genres</h2>
            <Link to="/">View all</Link>
          </div>
          <div className="genre-row">
            {genres.map((genre) => (
              <button key={genre} className="genre-pill" type="button">{genre}</button>
            ))}
          </div>
        </section>

        <section className="section-block">
          <div className="section-head">
            <h2>Latest movies</h2>
            <Link to="/">View all</Link>
          </div>

          {movies.length === 0 ? (
            <div className="search-status">No movies available right now.</div>
          ) : (
            <div className="movie-rail">
              {movies.map((movie) => <MovieCard key={movie.id} movie={movie} />)}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
