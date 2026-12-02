import MovieCarousel from './MovieCarousel'

export default function FeaturedMoviesSection({ title, movies }) {
  return (
    <section className="section-block latest-section">
      <div className="section-head"><h2>{title}</h2></div>
      {movies.length === 0 ? (
        <div className="search-status">Hiện chưa có phim.</div>
      ) : (
        <MovieCarousel movies={movies} badgeType="new" />
      )}
    </section>
  )
}
