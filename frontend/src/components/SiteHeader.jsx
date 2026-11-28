import { Link } from 'react-router-dom'
import SearchBox from './SearchBox'
import './SiteHeader.css'

export default function SiteHeader({ compact = false }) {
  return (
    <header className={`topbar${compact ? ' detail-topbar' : ''}`}>
      <Link to="/" className="brand-wrap">
        <div className="brand-mark">P</div>
        <span>PRAY4MOVIES</span>
      </Link>

      {!compact && (
        <nav className="nav">
          <Link to="/">Home</Link>
          <Link to="/">Movies</Link>
          <Link to="/">Series</Link>
          <Link to="/">New & Popular</Link>
        </nav>
      )}

      <div className="topbar-actions">
        <SearchBox />
        {!compact && <button className="primary-btn">Sign In</button>}
      </div>
    </header>
  )
}
