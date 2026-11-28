import { Link } from 'react-router-dom'
import './MovieCard.css'

export default function MovieCard({ movie }) {
  return (
    <article className="movie-card">
      <Link to={`/movie/${movie.slug}`} className="movie-link">
        <div
          className="movie-poster"
          style={{ backgroundImage: `url(${movie.image || movie.posterUrl})` }}
        >
          <div className="movie-overlay">
            <span className="movie-genre">{movie.genre}</span>
            <span className="play-button" aria-hidden="true">▶</span>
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
  )
}
