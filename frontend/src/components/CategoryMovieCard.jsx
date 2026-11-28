import { Link } from 'react-router-dom'

export default function CategoryMovieCard({ movie }) {
  const image = movie.image || movie.posterUrl
  const originalName = movie.originName?.trim()

  return (
    <article className="category-movie">
      <Link to={`/movie/${movie.slug}`} className="category-movie-link">
        <div className="category-movie-poster">
          {image && <img src={image} alt={`${movie.title} poster`} loading="lazy" />}
        </div>
        <h2 className="category-movie-title" title={movie.title}>{movie.title}</h2>
        {originalName && originalName !== movie.title && (
          <p className="category-movie-original" title={originalName}>{originalName}</p>
        )}
        <div className="category-movie-meta">
          <span>{movie.year}</span>
          <span>{movie.length}</span>
        </div>
      </Link>
    </article>
  )
}
