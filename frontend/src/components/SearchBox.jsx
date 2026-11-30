import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { searchMovies } from '../services/movieApi'
import './SearchBox.css'

export default function SearchBox() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const keyword = query.trim()
    if (keyword.length < 2) {
      setSuggestions([])
      setIsOpen(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      searchMovies(keyword, 1, 6, controller.signal)
        .then((data) => {
          setSuggestions(data)
          setIsOpen(true)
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
        <span className="search-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" focusable="false"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
        </span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => suggestions.length > 0 && setIsOpen(true)}
          onBlur={() => window.setTimeout(() => setIsOpen(false), 150)}
          placeholder="Search movies..."
          className="search-input"
          aria-label="Search movies"
        />
        <button type="submit" className="search-button" aria-label="Submit movie search">
          <span>Search</span><span className="search-button-arrow" aria-hidden="true">↵</span>
        </button>
      </form>

      {isOpen && (
        <div className="search-dropdown">
          {suggestions.length === 0 ? (
            <div className="search-empty">No suggestions found</div>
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
                <span>{movie.year} · {movie.genre}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
