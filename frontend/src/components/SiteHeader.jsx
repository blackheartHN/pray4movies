import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import SearchBox from './SearchBox'
import { getCategories } from '../services/movieApi'
import { useAuth } from '../context/AuthContext'
import './SiteHeader.css'
import logoUrl from '../assets/logo.png'

export default function SiteHeader({ compact = false }) {
  const menuRef = useRef(null)
  const { user } = useAuth()
  const [categories, setCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [genreQuery, setGenreQuery] = useState('')
  const [isScrolled, setIsScrolled] = useState(() => window.scrollY > 24)

  useEffect(() => {
    const controller = new AbortController()
    getCategories(controller.signal)
      .then(setCategories)
      .catch((error) => {
        if (error.name !== 'AbortError') setCategories([])
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoriesLoading(false)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 24)
    updateScrollState()
    window.addEventListener('scroll', updateScrollState, { passive: true })
    return () => window.removeEventListener('scroll', updateScrollState)
  }, [])

  useEffect(() => {
    if (!categoriesOpen) return undefined

    const closeOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setCategoriesOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setCategoriesOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [categoriesOpen])

  const filteredCategories = useMemo(() => {
    const query = genreQuery.trim().toLocaleLowerCase()
    if (!query) return categories
    return categories.filter((category) => category.name.toLocaleLowerCase().includes(query))
  }, [categories, genreQuery])

  const closeCategories = () => {
    setCategoriesOpen(false)
    setGenreQuery('')
  }

  return (
    <header className={`topbar${compact ? ' detail-topbar' : ''}${isScrolled ? ' is-scrolled' : ''}`}>
      <Link to="/" className="brand-wrap">
        <img className="brand-logo" src={logoUrl} alt="Pray4Movies" width="1200" height="207" />
      </Link>

      {!compact && (
        <nav className="nav">
          <Link to="/">Trang chủ</Link>
          <Link to="/movies/phim-le">Phim lẻ</Link>
          <Link to="/movies/phim-bo">Phim bộ</Link>
          <Link to="/movies/tv-shows">TV Shows</Link>
          <Link to="/movies/hoat-hinh">Hoạt hình</Link>
          <div className="nav-menu-wrap" ref={menuRef}>
            <button
              className={`nav-menu-trigger${categoriesOpen ? ' active' : ''}`}
              type="button"
              aria-expanded={categoriesOpen}
              aria-controls="genre-dropdown"
              onClick={() => setCategoriesOpen((open) => !open)}
            >
              Thể loại <span className="nav-menu-chevron" aria-hidden="true" />
            </button>
            {categoriesOpen && (
              <div className="genre-dropdown" id="genre-dropdown">
                <label className="genre-search-wrap">
                  <span className="genre-search-icon" aria-hidden="true">⌕</span>
                  <input
                    autoFocus
                    type="search"
                    value={genreQuery}
                    onChange={(event) => setGenreQuery(event.target.value)}
                    placeholder="Tìm thể loại..."
                    aria-label="Tìm thể loại"
                  />
                </label>
                <div className="genre-dropdown-list">
                  {categoriesLoading ? (
                    <p className="genre-dropdown-message">Đang tải thể loại...</p>
                  ) : filteredCategories.length > 0 ? (
                    filteredCategories.map((category) => (
                      <Link key={category.slug} to={`/category/${category.slug}`} onClick={closeCategories}>
                        {category.name}
                      </Link>
                    ))
                  ) : (
                    <p className="genre-dropdown-message">Không tìm thấy thể loại.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </nav>
      )}

      <div className="topbar-actions">
        <SearchBox />
        {user ? (
          <Link className="account-header-link" to="/account">{user.displayName}</Link>
        ) : (
          <Link className="account-header-link" to="/login">Đăng nhập</Link>
        )}
      </div>
    </header>
  )
}
