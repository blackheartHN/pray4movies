import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { searchMovies } from '../services/movieApi'
import './SearchBox.css'

export default function SearchBox() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [isOpen, setIsOpen] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)

  useEffect(() => {
    const keyword = query.trim()
    if (keyword.length < 2) {
      setSuggestions([])
      setIsOpen(false)
      setHasSearched(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      searchMovies(keyword, 1, 6, controller.signal)
        .then((data) => {
          setSuggestions(data.items || [])
          setIsOpen(true)
          setHasSearched(true)
        })
        .catch((error) => {
          if (error.name !== 'AbortError') {
            setSuggestions([])
            setIsOpen(false)
          }
        })
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const handleSubmit = (event) => {
    event.preventDefault()
    const keyword = query.trim()
    if (!keyword) return
    setIsOpen(false)
    navigate(`/search?q=${encodeURIComponent(keyword)}`)
  }

  return (
    <div className="search-box">
      <form onSubmit={handleSubmit} className="search-form">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => hasSearched && setIsOpen(true)}
          onBlur={() => window.setTimeout(() => setIsOpen(false), 150)}
          placeholder="Tìm phim..."
          className="search-input"
          aria-label="Tìm phim"
        />
        <button type="submit" className="search-button">Tìm</button>
      </form>

      {isOpen && (
        <div className="search-dropdown">
          <div className="search-dropdown-head">
            <span>Kết quả cho <em>“{query.trim()}”</em></span>
            <span className="search-dropdown-count">{suggestions.length} phim</span>
          </div>
          <div className="search-dropdown-list">
            {suggestions.length === 0 ? (
              <div className="search-empty">
                <span aria-hidden="true">⌕</span>
                <strong>Không tìm thấy phim nào</strong>
                <span>Thử từ khóa khác, ví dụ tên phim hoặc thể loại.</span>
              </div>
            ) : suggestions.map((movie) => (
              <Link
                key={movie.id}
                to={`/movie/${movie.slug}`}
                className="search-suggestion"
                onMouseDown={(event) => event.preventDefault()}
              >
                <div
                  className="suggestion-poster"
                  style={{ backgroundImage: `url(${movie.image || movie.posterUrl})` }}
                />
                <div className="suggestion-copy">
                  <strong>{movie.title}</strong>
                  <span>{[movie.year, movie.country || movie.genre].filter(Boolean).join(' · ')}</span>
                </div>
                <span className="suggestion-arrow" aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
          {suggestions.length > 0 && (
            <Link
              to={`/search?q=${encodeURIComponent(query.trim())}`}
              className="search-dropdown-foot"
              onMouseDown={(event) => event.preventDefault()}
            >
              Xem tất cả kết quả cho “{query.trim()}”
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
