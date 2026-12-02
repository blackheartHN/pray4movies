import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import { getMovieDetail } from '../services/movieApi'
import './WatchPage.css'

export default function WatchPage() {
  const { movieSlug } = useParams()
  const [movie, setMovie] = useState(null)
  const [selectedEpisode, setSelectedEpisode] = useState(null)
  const [watchError, setWatchError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setMovie(null)
    setSelectedEpisode(null)
    setWatchError('')

    getMovieDetail(movieSlug, controller.signal)
      .then((data) => {
        setMovie(data)
        setSelectedEpisode(data.servers?.[0]?.episodes?.[0] ?? null)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setWatchError('Không thể tải thông tin phim.')
      })

    return () => controller.abort()
  }, [movieSlug])

  if (watchError) return <div className="watch-shell"><SiteHeader compact /><div className="watch-status">{watchError}</div></div>
  if (!movie) return <div className="watch-shell"><SiteHeader compact /><div className="watch-status">Đang tải trình phát...</div></div>

  return (
    <div className="watch-shell">
      <SiteHeader compact />
      <main className="watch-page">
        <div className="watch-heading">
          <div>
            <span className="eyebrow">Đang phát</span>
            <h1>{movie.title}</h1>
          </div>
          <Link to={`/movie/${movieSlug}`} className="ghost-btn">Quay lại chi tiết phim</Link>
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
          <div className="watch-status">Hiện không có tập phim nào để phát.</div>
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
