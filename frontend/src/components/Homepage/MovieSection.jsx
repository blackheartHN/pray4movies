import { Link } from 'react-router-dom'
import MovieCarousel from './MovieCarousel'

export default function MovieSection({ title, movies, isLoading, loadingText, emptyText, viewAll, showSeriesStatus = false }) {
  return (
    <section className="section-block movie-type-section">
      <div className="section-head">
        <h2>{title}</h2>
        {viewAll && <Link className="section-view-all" to={viewAll}>Xem tất cả <span aria-hidden="true">›</span></Link>}
      </div>
      {isLoading ? (
        <div className="search-status">{loadingText}</div>
      ) : movies.length === 0 ? (
        <div className="search-status">{emptyText}</div>
      ) : (
        <MovieCarousel movies={movies} showSeriesStatus={showSeriesStatus} />
      )}
    </section>
  )
}
