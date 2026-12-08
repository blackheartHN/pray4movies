import { useEffect, useState } from 'react'
import SiteHeader from '../components/SiteHeader'
import BrowseTilesSection from '../components/Homepage/BrowseTilesSection'
import FeaturedMoviesSection from '../components/Homepage/FeaturedMoviesSection'
import HeroSection from '../components/Homepage/HeroSection'
import LandscapeMoviesSection from '../components/Homepage/LandscapeMoviesSection'
import MovieSection from '../components/Homepage/MovieSection'
import RankingsSection from '../components/Homepage/RankingsSection'
import { consumeHomepagePrefetch, getCategories, getCountries, getLatestMovies, getMovieDetail, getMoviesByCategory, getMoviesByCountry, getSeriesMovies, getSingleMovies, getTheaterMovies, getTrendingMovies, peekHomepagePrefetch } from '../services/movieApi'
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

export default function HomePage() {
  const [prefetchedMovies] = useState(peekHomepagePrefetch)
  const [movies, setMovies] = useState(prefetchedMovies ?? [])
  const [featuredMovieDetail, setFeaturedMovieDetail] = useState(null)
  const [categories, setCategories] = useState([])
  const [countries, setCountries] = useState([])
  const [seriesMovies, setSeriesMovies] = useState([])
  const [trendingMovies, setTrendingMovies] = useState([])
  const [singleMovies, setSingleMovies] = useState([])
  const [animeMovies, setAnimeMovies] = useState([])
  const [koreanMovies, setKoreanMovies] = useState([])
  const [theaterMovies, setTheaterMovies] = useState([])
  const [isSeriesLoading, setIsSeriesLoading] = useState(true)
  const [isSingleLoading, setIsSingleLoading] = useState(true)
  const [isAnimeLoading, setIsAnimeLoading] = useState(true)
  const [isKoreanLoading, setIsKoreanLoading] = useState(true)
  const [isTheaterLoading, setIsTheaterLoading] = useState(true)
  const [isLoading, setIsLoading] = useState(prefetchedMovies === null)

  useEffect(() => {
    const controller = new AbortController()

    const prefetched = consumeHomepagePrefetch()

    if (prefetched) {
      if (prefetched.length > 0) {
        getMovieDetail(prefetched[0].slug, controller.signal)
          .then(setFeaturedMovieDetail)
          .catch((error) => {
            if (error.name !== 'AbortError') setFeaturedMovieDetail(null)
          })
      }
    } else {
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
    }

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

    getTheaterMovies(1, controller.signal)
      .then((data) => setTheaterMovies(data.items || []))
      .catch((error) => {
        if (error.name !== 'AbortError') setTheaterMovies([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsTheaterLoading(false)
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
        <HeroSection movie={featuredMovie} isLoading={isLoading} />

                <BrowseTilesSection title="Thể loại phổ biến" items={popularGenres} variant="genre" />

                <FeaturedMoviesSection title="Phim mới nhất" movies={movies} />

                <BrowseTilesSection title="Phim theo quốc gia" items={featuredCountries} variant="country" />

                <FeaturedMoviesSection title="Phim chiếu rạp" movies={theaterMovies} isLoading={isTheaterLoading} loadingText="Đang tải phim chiếu rạp..." />

                <RankingsSection trendingMovies={trendingMovies} topRatedMovies={topRatedMovies} />

                <LandscapeMoviesSection title="Anime" movies={animeMovies} isLoading={isAnimeLoading} loadingText="Đang tải anime..." emptyText="Hiện chưa có phim anime." />

                <MovieSection title="Phim Lẻ" movies={singleMovies} isLoading={isSingleLoading} loadingText="Đang tải phim..." emptyText="Hiện chưa có phim." viewAll="/movies/phim-le" />

                <LandscapeMoviesSection title="Hàn Quốc" movies={koreanMovies} isLoading={isKoreanLoading} loadingText="Đang tải phim Hàn Quốc..." emptyText="Hiện chưa có phim Hàn Quốc." viewAll="/country/han-quoc" />

                <MovieSection title="Phim Bộ" movies={seriesMovies} isLoading={isSeriesLoading} loadingText="Đang tải phim bộ..." emptyText="Hiện chưa có phim bộ." viewAll="/movies/phim-bo" showSeriesStatus />

      </main>
    </div>
  )
}
