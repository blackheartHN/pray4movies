import { Link } from 'react-router-dom'

function getPlainText(value) {
  if (!value) return ''
  const document = new DOMParser().parseFromString(value, 'text/html')
  return document.body.textContent?.replace(/\s+/g, ' ').trim() || ''
}

export default function HeroSection({ movie }) {
  if (!movie) return null

  return (
    <section className="hero-panel">
      <div className="hero-backdrop-blur" style={{ backgroundImage: `url(${movie.backdropUrl || movie.image || movie.posterUrl})` }} />
      <img className="hero-backdrop" src={movie.backdropUrl || movie.image || movie.posterUrl} alt="" aria-hidden="true" fetchPriority="high" />
      <div className="hero-overlay" />
      <div className="hero-copy">
        <span className="eyebrow">Mới cập nhật</span>
        <h1>{movie.title}</h1>
        {movie.originName && <div className="hero-original-name">{movie.originName}</div>}
        {getPlainText(movie.description) && <p className="hero-introduction">{getPlainText(movie.description)}</p>}
        <div className="hero-taxonomy">
          {movie.genre && movie.genre !== 'Unknown' && <div><span>Thể loại</span>{movie.genre}</div>}
          {movie.country && <div><span>Quốc gia</span>{movie.country}</div>}
        </div>
        <div className="meta-row hero-meta-row">
          {movie.year && movie.year !== 'N/A' && <span>{movie.year}</span>}
          {movie.length && movie.length !== 'N/A' && <span>{movie.length}</span>}
          {Number.parseFloat(movie.tmdbRating || movie.rating) > 0 && <span>★ {movie.tmdbRating || movie.rating}</span>}
        </div>
        <div className="cta-row">
          <Link to={`/watch/${movie.slug}`} className="primary-btn large"><span aria-hidden="true">▶</span> Xem ngay</Link>
          <Link to={`/movie/${movie.slug}`} className="ghost-btn large"><span aria-hidden="true">ⓘ</span> Thông tin</Link>
        </div>
      </div>
      <div className="poster-badge">New</div>
    </section>
  )
}
