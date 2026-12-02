import { useEffect, useState } from 'react'
import CategoryMovieCard from '../CategoryMovieCard'

function RankedMovieList({ title, movies: rankedMovies, metric }) {
  const [page, setPage] = useState(0)
  const pageCount = Math.max(1, Math.ceil(rankedMovies.length / 5))

  useEffect(() => {
    if (pageCount < 2) return undefined
    const timer = window.setInterval(() => setPage((current) => (current + 1) % pageCount), 5000)
    return () => window.clearInterval(timer)
  }, [pageCount])

  return (
    <div className="ranking-panel">
      <h2>{title}</h2>
      {rankedMovies.length > 0 ? (
        <>
          <div className="ranking-viewport">
            <div className="ranking-track" style={{ height: `${pageCount * 100}%`, transform: `translateY(-${page * (100 / pageCount)}%)` }}>
              {Array.from({ length: pageCount }, (_, pageIndex) => (
                <div className="ranking-page" key={pageIndex} style={{ flexBasis: `${100 / pageCount}%` }}>
                  {rankedMovies.slice(pageIndex * 5, pageIndex * 5 + 5).map((movie, itemIndex) => (
                    <div className="ranking-card" key={movie.id}>
                      <CategoryMovieCard movie={movie} rank={pageIndex * 5 + itemIndex + 1} extraMeta={metric(movie)} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
          {pageCount > 1 && <div className="ranking-page-dots">{Array.from({ length: pageCount }, (_, index) => <span key={index} className={index === page ? 'active' : ''} />)}</div>}
        </>
      ) : <div className="ranking-empty">Hiện chưa có phim.</div>}
    </div>
  )
}

export default function RankingsSection({ trendingMovies, topRatedMovies }) {
  return (
    <section className="section-block rankings-section">
      <div className="homepage-rankings">
        <RankedMovieList title="Phim đang trending" movies={trendingMovies} metric={(movie) => Number(movie.viewCount).toLocaleString() + ' lượt xem'} />
        <RankedMovieList title="Top phim trong tuần" movies={topRatedMovies} metric={() => ''} />
      </div>
    </section>
  )
}
