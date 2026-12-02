import { Link } from 'react-router-dom'

export default function BrowseTilesSection({ title, items, variant }) {
  const isGenre = variant === 'genre'
  const sectionClass = isGenre ? 'genre-section' : 'country-section'
  const rowClass = isGenre ? 'genre-row' : 'country-row'
  const tileClass = isGenre ? 'genre-pill' : 'country-pill'
  const route = isGenre ? 'category' : 'country'

  return (
    <section className={`section-block ${sectionClass}`}>
      <div className="section-head"><h2>{title}</h2></div>
      <div className={rowClass}>
        {items.map((item) => (
          <Link key={item.slug} className={tileClass} to={`/${route}/${item.slug}`}>
            <span>{item.name}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
