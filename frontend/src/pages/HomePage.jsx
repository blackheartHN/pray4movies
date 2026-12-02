import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import CategoryMovieCard from '../components/CategoryMovieCard'
import SiteHeader from '../components/SiteHeader'
import { getCategories, getCountries, getLatestMovies, getMovieDetail, getMoviesByCategory, getMoviesByCountry, getSeriesMovies, getSingleMovies, getTrendingMovies } from '../services/movieApi'
import './HomePage.css'

const popularGenresFallback = [
  { slug: 'hanh-dong', name: 'Hành Động' },
  { slug: 'tinh-cam', name: 'Tình Cảm' },
  { slug: 'hai-huoc', name: 'Hài Hước' },
  { slug: 'kinh-di', name: 'Kinh Dị' },
  { slug: 'vien-tuong', name: 'Viễn Tưởng' },
  { slug: 'phieu-luu', name: 'Phiêu Lưu' },
]
const featuredCountriesFallback = [
  { slug: 'han-quoc', name: 'Hàn Quốc' },
  { slug: 'nhat-ban', name: 'Nhật Bản' },
  { slug: 'trung-quoc', name: 'Trung Quốc' },
  { slug: 'viet-nam', name: 'Việt Nam' },
  { slug: 'hong-kong', name: 'Hồng Kông' },
  { slug: 'thai-lan', name: 'Thái Lan' },
]

function scrollLatestMovies(track, direction) {
  if (!track) return
  const firstMovie = track.querySelector('.category-movie')
  if (!firstMovie) return

  const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0
  const step = firstMovie.getBoundingClientRect().width + gap
  const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - step / 2

  if (direction > 0 && atEnd) {
    track.scrollTo({ left: 0, behavior: 'smooth' })
  } else if (direction < 0 && track.scrollLeft <= step / 2) {
    track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' })
  } else {
    track.scrollBy({ left: step * direction, behavior: 'smooth' })
  }
}

function getPlainText(value) {
  if (!value) return ''
  const document = new DOMParser().parseFromString(value, 'text/html')
  return document.body.textContent?.replace(/\s+/g, ' ').trim() || ''
}

function getMovieBadge(movie, badgeType) {
  if (badgeType === 'new') return 'MỚI'

  const length = movie.length || ''
  if (/\bfull\b/i.test(length)) return 'TRỌN BỘ'
  const episode = length.match(/(?:tập|episode|ep)\s*([\d]+)/i)
  if (episode) return `TẬP ${episode[1]}`
  return null
}

function LatestMoviesCarousel({ movies, badgeType, showSeriesStatus = false, landscape = false }) {
  const trackRef = useRef(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false, suppressClick: false })
  const autoPositionRef = useRef(0)

  function updateNavigation() {
    const track = trackRef.current
    if (!track) return
    const maxScroll = track.scrollWidth - track.clientWidth
    setCanScrollLeft(track.scrollLeft > 2)
    setCanScrollRight(track.scrollLeft < maxScroll - 2)
  }

  useEffect(() => {
    const track = trackRef.current
    if (!track) return undefined

    updateNavigation()
    track.addEventListener('scroll', updateNavigation, { passive: true })
    window.addEventListener('resize', updateNavigation)
    const resizeObserver = new ResizeObserver(updateNavigation)
    resizeObserver.observe(track)

    return () => {
      track.removeEventListener('scroll', updateNavigation)
      window.removeEventListener('resize', updateNavigation)
      resizeObserver.disconnect()
    }
  }, [movies.length])

  useEffect(() => {
    const track = trackRef.current
    if (!landscape || !track) return undefined

    let frameId
    let previousTime = 0
    let direction = 1
    const pixelsPerSecond = 38
    autoPositionRef.current = track.scrollLeft

    function animate(time) {
      if (previousTime && !dragRef.current.active) {
        const maxScroll = track.scrollWidth - track.clientWidth
        if (maxScroll > 0) {
          const next = autoPositionRef.current + direction * ((time - previousTime) / 1000) * pixelsPerSecond
          if (next >= maxScroll) {
            autoPositionRef.current = maxScroll
            direction = -1
          } else if (next <= 0) {
            autoPositionRef.current = 0
            direction = 1
          } else {
            autoPositionRef.current = next
          }
          track.scrollLeft = autoPositionRef.current
        }
      }
      previousTime = time
      frameId = window.requestAnimationFrame(animate)
    }

    frameId = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(frameId)
  }, [landscape, movies.length])

  function startDrag(event) {
    if (!landscape || event.button !== 0) return
    const track = trackRef.current
    if (!track) return
    dragRef.current = {
      active: true,
      startX: event.clientX,
      scrollLeft: track.scrollLeft,
      moved: false,
      suppressClick: false,
    }
    autoPositionRef.current = track.scrollLeft
  }

  function moveDrag(event) {
    const drag = dragRef.current
    const track = trackRef.current
    if (!drag.active || !track) return
    const distance = event.clientX - drag.startX
    if (Math.abs(distance) > 8 && !drag.moved) {
      drag.moved = true
      event.currentTarget.setPointerCapture(event.pointerId)
      event.currentTarget.classList.add('is-dragging')
    }
    if (drag.moved) {
      event.preventDefault()
      track.scrollLeft = drag.scrollLeft - distance
      autoPositionRef.current = track.scrollLeft
    }
  }

  function stopDrag() {
    if (!dragRef.current.active) return
    const suppressClick = dragRef.current.moved
    dragRef.current.active = false
    dragRef.current.suppressClick = suppressClick
    trackRef.current?.classList.remove('is-dragging')
    if (trackRef.current) autoPositionRef.current = trackRef.current.scrollLeft
    if (suppressClick) window.setTimeout(() => { dragRef.current.suppressClick = false }, 250)
  }

  function preventDraggedClick(event) {
    if (!dragRef.current.suppressClick) return
    event.preventDefault()
    event.stopPropagation()
    dragRef.current.suppressClick = false
  }

  return (
      <div className={`latest-carousel${canScrollRight ? ' has-next' : ''}`}>
      <div
        className={landscape ? "latest-movie-track latest-movie-track--landscape" : "latest-movie-track"}
        ref={trackRef}
        onScroll={updateNavigation}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onClickCapture={preventDraggedClick}
        onDragStart={(event) => { if (landscape) event.preventDefault() }}
      >
        {movies.map((movie) => <CategoryMovieCard key={movie.id} movie={movie} badge={getMovieBadge(movie, badgeType)} showSeriesStatus={showSeriesStatus} landscape={landscape} />)}
      </div>
      <div className="latest-carousel-controls" aria-label="Điều hướng phim mới nhất">
        {!landscape && canScrollLeft && (
          <button className="latest-carousel-arrow latest-carousel-arrow--left" type="button" aria-label="Phim trước" onClick={() => scrollLatestMovies(trackRef.current, -1)}>
            <span aria-hidden="true">←</span>
          </button>
        )}
        {!landscape && canScrollRight && (
          <button className="latest-carousel-arrow latest-carousel-arrow--right" type="button" aria-label="Phim tiếp theo" onClick={() => scrollLatestMovies(trackRef.current, 1)}>
            <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
    </div>
  )
}

export default function HomePage() {
  const [movies, setMovies] = useState([])
  const [featuredMovieDetail, setFeaturedMovieDetail] = useState(null)
  const [categories, setCategories] = useState([])
  const [countries, setCountries] = useState([])
  const [seriesMovies, setSeriesMovies] = useState([])
  const [trendingMovies, setTrendingMovies] = useState([])
  const [singleMovies, setSingleMovies] = useState([])
  const [animeMovies, setAnimeMovies] = useState([])
  const [koreanMovies, setKoreanMovies] = useState([])
  const [isSeriesLoading, setIsSeriesLoading] = useState(true)
  const [isSingleLoading, setIsSingleLoading] = useState(true)
  const [isAnimeLoading, setIsAnimeLoading] = useState(true)
  const [isKoreanLoading, setIsKoreanLoading] = useState(true)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()

    getLatestMovies(1, controller.signal)
      .then((data) => {
        setMovies(data)
        if (data.length > 0) {
          getMovieDetail(data[0].slug, controller.signal)
            .then(setFeaturedMovieDetail)
            .catch((error) => {
              if (error.name !== 'AbortError') setFeaturedMovieDetail(null)
            })
        }
      })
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

    getCountries(controller.signal)
      .then(setCountries)
      .catch((error) => {
        if (error.name !== 'AbortError') setCountries([])
      })

    const animePages = [1, 2].flatMap((page) => [
      getMoviesByCategory('hoat-hinh', page, controller.signal),
      getMoviesByCountry('nhat-ban', page, controller.signal),
    ])
    Promise.allSettled(animePages)
      .then((results) => {
        const categoryMovies = results
          .filter((_, index) => index % 2 === 0)
          .flatMap((result) => result.status === 'fulfilled' ? result.value.items : [])
        const japanIds = new Set(results
          .filter((_, index) => index % 2 === 1)
          .flatMap((result) => result.status === 'fulfilled' ? result.value.items : [])
          .map((movie) => movie.id))
        const uniqueAnime = categoryMovies.filter((movie, index, all) =>
          japanIds.has(movie.id) && all.findIndex((candidate) => candidate.id === movie.id) === index)
        setAnimeMovies(uniqueAnime.slice(0, 10))
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsAnimeLoading(false)
      })

    getMoviesByCountry('han-quoc', 1, controller.signal)
      .then((data) => setKoreanMovies(data.items || []))
      .catch((error) => {
        if (error.name !== 'AbortError') setKoreanMovies([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsKoreanLoading(false)
      })

    getSingleMovies(1, controller.signal)
      .then((data) => setSingleMovies(data.items || []))
      .catch((error) => {
        if (error.name !== 'AbortError') setSingleMovies([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsSingleLoading(false)
      })

    getSeriesMovies(1, controller.signal)
      .then((data) => setSeriesMovies(data.items || []))
      .catch((error) => {
        if (error.name !== 'AbortError') setSeriesMovies([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsSeriesLoading(false)
      })

    getTrendingMovies(controller.signal)
      .then(setTrendingMovies)
      .catch((error) => {
        if (error.name !== 'AbortError') setTrendingMovies([])
      })

    return () => controller.abort()
  }, [])

  const categoriesBySlug = new Map(categories.map((category) => [category.slug, category]))
  const popularGenres = popularGenresFallback.map((fallback) => ({
    ...fallback,
    ...categoriesBySlug.get(fallback.slug),
  }))
  const countriesBySlug = new Map(countries.map((country) => [country.slug, country]))
  const featuredCountries = featuredCountriesFallback.map((fallback) => ({
    ...fallback,
    ...countriesBySlug.get(fallback.slug),
  }))
  const topRatedMovies = [...movies, ...singleMovies, ...seriesMovies]
    .filter((movie, index, all) => all.findIndex((candidate) => candidate.id === movie.id) === index)
    .filter((movie) => Number.parseFloat(movie.tmdbRating) > 0 && Number.parseInt(movie.tmdbVoteCount, 10) > 0)
    .sort((a, b) => Number.parseFloat(b.tmdbRating) - Number.parseFloat(a.tmdbRating))
    .slice(0, 10)
  const featuredMovie = movies[0]
    ? { ...movies[0], ...(featuredMovieDetail?.slug === movies[0].slug ? featuredMovieDetail : {}) }
    : null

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
        ) : (
          <div className="ranking-empty">Hiện chưa có phim.</div>
        )}
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="app-shell home-shell">
        <SiteHeader />
        <main className="page-content">
          <div className="search-status">Đang tải phim...</div>
        </main>
      </div>
    )
  }

  return (
    <div className="app-shell home-shell">
      <SiteHeader />
      <main className="page-content">
        {movies.length > 0 && (
          <section
            className="hero-panel"
          >
            <div className="hero-backdrop-blur" style={{ backgroundImage: `url(${featuredMovie.backdropUrl || featuredMovie.image || featuredMovie.posterUrl})` }} />
            <img className="hero-backdrop" src={featuredMovie.backdropUrl || featuredMovie.image || featuredMovie.posterUrl} alt="" aria-hidden="true" fetchPriority="high" />
            <div className="hero-overlay" />
            <div className="hero-copy">
              <span className="eyebrow">Mới cập nhật</span>
              <h1>{featuredMovie.title}</h1>

              {featuredMovie.originName && <div className="hero-original-name">{featuredMovie.originName}</div>}
              {getPlainText(featuredMovie.description) && <p className="hero-introduction">{getPlainText(featuredMovie.description)}</p>}

              <div className="hero-taxonomy">
                {featuredMovie.genre && featuredMovie.genre !== 'Unknown' && (
                  <div><span>Thể loại</span>{featuredMovie.genre}</div>
                )}
                {featuredMovie.country && (
                  <div><span>Quốc gia</span>{featuredMovie.country}</div>
                )}
              </div>

              <div className="meta-row hero-meta-row">
                {featuredMovie.year && featuredMovie.year !== 'N/A' && <span>{featuredMovie.year}</span>}
                {featuredMovie.length && featuredMovie.length !== 'N/A' && <span>{featuredMovie.length}</span>}
                {Number.parseFloat(featuredMovie.tmdbRating || featuredMovie.rating) > 0 && (
                  <span>★ {featuredMovie.tmdbRating || featuredMovie.rating}</span>
                )}
              </div>

              <div className="cta-row">
                <Link to={`/watch/${featuredMovie.slug}`} className="primary-btn large">
                  <span aria-hidden="true">▶</span> Xem ngay
                </Link>
                <Link to={`/movie/${featuredMovie.slug}`} className="ghost-btn large">
                  <span aria-hidden="true">ⓘ</span> Thông tin
                </Link>
              </div>
            </div>

            <div className="poster-badge">New</div>
          </section>
        )}

        <section className="section-block genre-section">
          <div className="section-head">
            <h2>Thể loại phổ biến</h2>
          </div>
          <div className="genre-row">
            {popularGenres.map((genre) => (
              <Link key={genre.slug} className="genre-pill" to={`/category/${genre.slug}`}>
                <span>{genre.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section-block latest-section">
          <div className="section-head">
            <h2>Phim mới nhất</h2>
          </div>

          {movies.length === 0 ? (
            <div className="search-status">Hiện chưa có phim.</div>
          ) : (
            <LatestMoviesCarousel movies={movies} badgeType="new" />
          )}
        </section>

        <section className="section-block country-section">
          <div className="section-head">
            <h2>Phim theo quốc gia</h2>
          </div>
          <div className="country-row">
            {featuredCountries.map((country) => (
              <Link key={country.slug} className="country-pill" to={`/country/${country.slug}`}>
                <span>{country.name}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section-block rankings-section">
          <div className="homepage-rankings">
            <RankedMovieList
              title="Phim đang trending"
              movies={trendingMovies}
              metric={(movie) => Number(movie.viewCount).toLocaleString() + ' lượt xem'}
            />
            <RankedMovieList
              title="Top phim trong tuần"
              movies={topRatedMovies}
              metric={() => ''}
            />
          </div>
        </section>

        <section className="section-block movie-type-section landscape-section">
          <div className="section-head">
            <h2>Anime</h2>
          </div>
          {isAnimeLoading ? (
            <div className="search-status">Đang tải anime...</div>
          ) : animeMovies.length === 0 ? (
            <div className="search-status">Hiện chưa có phim anime.</div>
          ) : (
            <LatestMoviesCarousel movies={animeMovies} landscape />
          )}
        </section>

        <section className="section-block movie-type-section">
          <div className="section-head">
            <h2>Phim Lẻ</h2>
            <Link className="section-view-all" to="/movies/phim-le">Xem tất cả <span aria-hidden="true">›</span></Link>
          </div>
          {isSingleLoading ? (
            <div className="search-status">Đang tải phim...</div>
          ) : singleMovies.length === 0 ? (
            <div className="search-status">Hiện chưa có phim.</div>
          ) : (
            <LatestMoviesCarousel movies={singleMovies} />
          )}
        </section>

        <section className="section-block movie-type-section landscape-section">
          <div className="section-head">
            <h2>Hàn Quốc</h2>
            <Link className="section-view-all" to="/country/han-quoc">Xem tất cả <span aria-hidden="true">›</span></Link>
          </div>
          {isKoreanLoading ? (
            <div className="search-status">Đang tải phim Hàn Quốc...</div>
          ) : koreanMovies.length === 0 ? (
            <div className="search-status">Hiện chưa có phim Hàn Quốc.</div>
          ) : (
            <LatestMoviesCarousel movies={koreanMovies} landscape />
          )}
        </section>

        <section className="section-block movie-type-section">
          <div className="section-head">
            <h2>Phim Bộ</h2>
            <Link className="section-view-all" to="/movies/phim-bo">Xem tất cả <span aria-hidden="true">›</span></Link>
          </div>
          {isSeriesLoading ? (
            <div className="search-status">Đang tải phim bộ...</div>
          ) : seriesMovies.length === 0 ? (
            <div className="search-status">Hiện chưa có phim bộ.</div>
          ) : (
            <LatestMoviesCarousel movies={seriesMovies} showSeriesStatus />
          )}
        </section>

      </main>
    </div>
  )
}
