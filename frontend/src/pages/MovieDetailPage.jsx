import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import { getMovieDetail } from '../services/movieApi'
import './MovieDetailPage.css'

function getPlainText(value) {
  if (!value) return ''
  const document = new DOMParser().parseFromString(value, 'text/html')
  return (document.body.textContent || '').replace(/\s+/g, ' ').trim()
}

export default function MovieDetailPage() {
  const { movieSlug } = useParams()
  const [movie, setMovie] = useState(null)
  const [detailError, setDetailError] = useState('')
  const [activeTab, setActiveTab] = useState('episodes')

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
    return <div className="detail-shell"><SiteHeader /><div className="search-status">{detailError}</div></div>
  }

  if (!movie) return <div className="detail-shell"><SiteHeader /><div className="search-status">Đang tải...</div></div>

  const episodeCount = movie.servers?.reduce((total, server) => total + (server.episodes?.length || 0), 0) || 0
  const introduction = getPlainText(movie.description) || 'Thông tin phim đang được cập nhật.'

  return (
    <div className="reference-detail-shell">
      <SiteHeader />

      <main className="reference-detail-page">
        <section
          className="reference-detail-banner"
          aria-label={`Ảnh nền cho phim ${movie.title}`}
        >
          <div className="reference-detail-backdrop-blur" style={{ backgroundImage: `url(${movie.backdropUrl || movie.image || movie.posterUrl})` }} />
          <img className="reference-detail-backdrop" src={movie.backdropUrl || movie.image || movie.posterUrl} alt="" aria-hidden="true" fetchPriority="high" />
          <div className="reference-detail-banner-fade" />
        </section>

        <section className="reference-detail-content">
          <div className="reference-detail-grid">
            <aside className="reference-detail-sidebar">
              <div
                className="reference-detail-poster"
                style={{ backgroundImage: `url(${movie.posterUrl || movie.image})` }}
                aria-label={movie.title}
              />

              <div className="reference-detail-title">
                <h1>{movie.title}</h1>
                {movie.originName && movie.originName !== movie.title && (
                  <h2>{movie.originName}</h2>
                )}
              </div>

              <div className="reference-detail-pills">
                <span className="reference-pill reference-pill-free">Vietsub</span>
                <span className="reference-pill">{movie.year || '—'}</span>
                <span className="reference-pill">{episodeCount || 0} tập</span>
              </div>

              <div className="reference-detail-info">
                <p><strong>Giới thiệu:</strong> {introduction}</p>
                <p><strong>Thời lượng:</strong> {movie.length || 'Đang cập nhật'}</p>
                <p><strong>Thể loại:</strong> {movie.genre || 'Đang cập nhật'}</p>
              </div>
            </aside>

            <div className="reference-detail-main">
              <section className="reference-detail-action-card">
                <div className="reference-detail-actions">
                  <Link to={`/watch/${movie.slug}`} className="reference-watch-button">
                    <span aria-hidden="true">▶</span>
                    Xem ngay
                  </Link>

                  {movie.trailerUrl && (
                    <a
                      href={movie.trailerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="reference-circle-action"
                      aria-label="Xem trailer"
                      title="Xem trailer"
                    >
                      ▶
                    </a>
                  )}

                  <button type="button" className="reference-circle-action" aria-label="Yêu thích" title="Yêu thích">
                    ♥
                  </button>

                  <button type="button" className="reference-circle-action" aria-label="Thêm vào danh sách" title="Thêm vào danh sách">
                    +
                  </button>

                  <button
                    type="button"
                    className="reference-circle-action"
                    aria-label="Chia sẻ"
                    title="Chia sẻ"
                    onClick={() => navigator.share?.({ title: movie.title, url: window.location.href })}
                  >
                    ↗
                  </button>
                </div>

                <nav className="reference-detail-tabs" aria-label="Movie detail sections">
                  <button
                    type="button"
                    className={activeTab === 'episodes' ? 'active' : ''}
                    onClick={() => setActiveTab('episodes')}
                  >
                    Tập phim
                  </button>
                  <button
                    type="button"
                    className={activeTab === 'servers' ? 'active' : ''}
                    onClick={() => setActiveTab('servers')}
                  >
                    Phiên bản
                  </button>
                  <button
                    type="button"
                    className={activeTab === 'cast' ? 'active' : ''}
                    onClick={() => setActiveTab('cast')}
                  >
                    Diễn viên
                  </button>
                </nav>

                {activeTab === 'episodes' && (
                  <div className="reference-episode-grid">
                    {(movie.servers?.length ?? 0) > 0 ? (
                      movie.servers.flatMap((server, serverIndex) =>
                        server.episodes.map((episode) => (
                          <Link
                            key={`${server.name}-${episode.slug}`}
                            to={`/watch/${movie.slug}?server=${serverIndex + 1}&tap=${encodeURIComponent(episode.slug)}`}
                            className="reference-episode-button"
                          >
                            {episode.name}
                          </Link>
                        ))
                      )
                    ) : (
                      <div className="reference-detail-empty">Danh sách tập đang được cập nhật.</div>
                    )}
                  </div>
                )}

                {activeTab === 'servers' && (
                  <div className="reference-server-grid">
                    {(movie.servers?.length ?? 0) > 0 ? movie.servers.map((server, serverIndex) => (
                      <article key={server.name} className="reference-server-card">
                        <div className="reference-server-mark">{serverIndex === 0 ? 'HQ' : 'ALT'}</div>
                        <div>
                          <h3>{server.name}</h3>
                          <p>{serverIndex === 0 ? 'Primary high-quality source' : 'Alternative playback source'}</p>
                        </div>
                        <Link
                          to={`/watch/${movie.slug}?server=${serverIndex + 1}`}
                          className="reference-server-button"
                        >
                          Xem phiên bản này
                        </Link>
                      </article>
                    )) : (
                      <div className="reference-detail-empty">Danh sách phiên bản đang được cập nhật.</div>
                    )}
                  </div>
                )}

                {activeTab === 'cast' && (
                  <div className="reference-cast-grid">
                    {(movie.cast || []).length > 0 ? movie.cast.map((person) => (
                      <div key={person} className="reference-cast-card">
                        <div className="reference-cast-avatar">{person.charAt(0).toUpperCase()}</div>
                        <p>{person}</p>
                      </div>
                    )) : (
                      <div className="reference-detail-empty">Thông tin diễn viên đang được cập nhật.</div>
                    )}
                  </div>
                )}
              </section>

              <section className="reference-server-section">
                <h2>Các phiên bản hiện có</h2>
                <div className="reference-server-grid">
                  {(movie.servers?.length ?? 0) > 0 ? movie.servers.map((server, serverIndex) => (
                    <article key={server.name} className="reference-server-card">
                      <div className="reference-server-mark">{serverIndex === 0 ? 'HQ' : 'ALT'}</div>
                      <div>
                        <h3>Server {serverIndex + 1}</h3>
                        <p>{server.name}</p>
                      </div>
                      <Link
                        to={`/watch/${movie.slug}?server=${serverIndex + 1}`}
                        className="reference-server-button"
                      >
                        Xem phiên bản này
                      </Link>
                    </article>
                  )) : (
                    <div className="reference-detail-empty">Danh sách phiên bản đang được cập nhật.</div>
                  )}
                </div>
              </section>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
