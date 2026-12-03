import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import { getMovieDetail } from '../services/movieApi'
import * as accountApi from '../services/accountApi'
import { useAuth } from '../context/AuthContext'
import './WatchPage.css'

export default function WatchPage() {
  const { movieSlug } = useParams()
  const { user } = useAuth()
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
        if (error.name !== 'AbortError') setWatchError('Failed to load movie details')
      })

    return () => controller.abort()
  }, [movieSlug])

  useEffect(() => {
    if (!user || !movie || !selectedEpisode) return

    accountApi.updateWatchHistory({
      movieSlug,
      movieTitle: movie.title,
      posterUrl: movie.posterUrl || movie.image,
      episodeSlug: selectedEpisode.slug,
      episodeName: selectedEpisode.name,
    }).catch(() => {})
  }, [user, movie, selectedEpisode, movieSlug])

  if (watchError) return <div className="watch-shell"><SiteHeader compact /><div className="watch-status">{watchError}</div></div>
  if (!movie) return <div className="watch-shell"><SiteHeader compact /><div className="watch-status">Loading player...</div></div>

  return (
    <div className="watch-shell">
      <SiteHeader compact />
      <main className="watch-page">
        <div className="watch-heading">
          <div>
            <span className="eyebrow">Now playing</span>
            <h1>{movie.title}</h1>
          </div>
          <Link to={`/movie/${movieSlug}`} className="ghost-btn">Back to details</Link>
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
          <div className="watch-status">No playable episode is available.</div>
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
