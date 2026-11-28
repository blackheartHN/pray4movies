import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import MovieCard from '../components/MovieCard'
import SiteHeader from '../components/SiteHeader'
import { getCategories, getLatestMovies } from '../services/movieApi'
import './HomePage.css'

const popularGenresFallback = [
  { slug: 'hanh-dong', name: 'Hành Động' },
  { slug: 'tinh-cam', name: 'Tình Cảm' },
  { slug: 'hai-huoc', name: 'Hài Hước' },
  { slug: 'kinh-di', name: 'Kinh Dị' },
  { slug: 'vien-tuong', name: 'Viễn Tưởng' },
  { slug: 'phieu-luu', name: 'Phiêu Lưu' },
]

export default function HomePage() {
  const [movies, setMovies] = useState([])
  const [categories, setCategories] = useState([])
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

    getCategories(controller.signal)
      .then(setCategories)
      .catch((error) => {
        if (error.name !== 'AbortError') setCategories([])
      })

    return () => controller.abort()
  }, [])

  const categoriesBySlug = new Map(categories.map((category) => [category.slug, category]))
  const popularGenres = popularGenresFallback.map((fallback) => ({
    ...fallback,
    ...categoriesBySlug.get(fallback.slug),
  }))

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
          </div>
          <div className="genre-row">
            {popularGenres.map((genre) => (
              <Link key={genre.slug} className="genre-pill" to={`/category/${genre.slug}`}>
                <span>{genre.name}</span>
                <small>Browse films <span aria-hidden="true">›</span></small>
              </Link>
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
