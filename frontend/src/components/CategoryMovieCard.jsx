import { Link } from 'react-router-dom'

export default function CategoryMovieCard({ movie, badge, showSeriesStatus = false, rank, extraMeta, landscape = false }) {
  const image = landscape
    ? movie.backdropUrl || movie.image || movie.posterUrl
    : movie.image || movie.posterUrl
  const originalName = movie.originName?.trim()
  const episodeCurrent = movie.episodeCurrent?.trim() || ''
  const posterBadge = showSeriesStatus
    ? (episodeCurrent.toLowerCase() === 'full' ? 'TRỌN BỘ' : episodeCurrent)
    : badge

  return (
    <article className="category-movie">
      <Link to={`/movie/${movie.slug}`} className="category-movie-link" draggable={landscape ? false : undefined}>
        <div className="category-movie-poster">
          {image && <img src={image} alt={landscape ? `${movie.title} ảnh nền` : `${movie.title} áp phích`} loading="lazy" />}
          {posterBadge && <span className="movie-poster-badge">{posterBadge}</span>}
          {rank && <span className="movie-rank-badge">{rank}</span>}
        </div>
        <div className="category-movie-info">
          <h2 className="category-movie-title" title={movie.title}>{movie.title}</h2>
          {originalName && originalName !== movie.title && (
            <p className="category-movie-original" title={originalName}>{originalName}</p>
          )}
          <div className="category-movie-meta">
          {Number.parseFloat(movie.rating) > 0 && <span className="category-movie-rating">{Number.parseFloat(movie.rating).toFixed(1)}★</span>}
          <span>{movie.year}</span>
          {movie.length && movie.length !== 'N/A' && <span>{movie.length}</span>}
            {extraMeta && <span className="category-movie-extra-meta">{extraMeta}</span>}
          </div>
        </div>
      </Link>
    </article>
  )
}
