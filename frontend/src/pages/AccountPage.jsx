import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import { useAuth } from '../context/AuthContext'
import * as accountApi from '../services/accountApi'
import './AuthPage.css'
import './CategoryPage.css'

export default function AccountPage() {
  const { user, logout, refreshSession } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('profile')
  const [favorites, setFavorites] = useState([])
  const [history, setHistory] = useState([])
  const [comments, setComments] = useState([])
  const [displayName, setDisplayName] = useState(user?.displayName || '')
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)

  useEffect(() => {
    setDisplayName(user?.displayName || '')
  }, [user?.displayName])

  useEffect(() => {
    let active = true
    setError('')

    if (tab === 'favorites') {
      setLoading(true)
      accountApi.getFavorites()
        .then((items) => active && setFavorites(items))
        .catch((requestError) => active && setError(requestError.message))
        .finally(() => active && setLoading(false))
    }
    if (tab === 'history') {
      setLoading(true)
      accountApi.getWatchHistory()
        .then((items) => active && setHistory(items))
        .catch((requestError) => active && setError(requestError.message))
        .finally(() => active && setLoading(false))
    }
    if (tab === 'comments') {
      setLoading(true)
      accountApi.getAccountComments()
        .then((data) => active && setComments(data.items || []))
        .catch((requestError) => active && setError(requestError.message))
        .finally(() => active && setLoading(false))
    }

    return () => { active = false }
  }, [tab])

  useEffect(() => {
    accountApi.getFavorites().then(setFavorites).catch(() => {})
    accountApi.getWatchHistory().then(setHistory).catch(() => {})
    accountApi.getAccountComments().then((data) => setComments(data.items || [])).catch(() => {})
  }, [])

  async function saveProfile(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSavingProfile(true)
    try {
      await accountApi.updateProfile({ displayName })
      await refreshSession()
      setMessage('Đã cập nhật tên hiển thị.')
    } catch (requestError) {
      setError(requestError.data?.message || requestError.message)
    } finally {
      setSavingProfile(false)
    }
  }

  async function savePassword(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSavingPassword(true)
    try {
      await accountApi.changePassword(passwords)
      setPasswords({ currentPassword: '', newPassword: '' })
      setMessage('Đã đổi mật khẩu thành công.')
    } catch (requestError) {
      setError(requestError.data?.message || requestError.message)
    } finally {
      setSavingPassword(false)
    }
  }

  async function exportData() {
    setError('')
    setMessage('')
    try {
      const data = await accountApi.exportAccount()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'pray4movies-account.json'
      anchor.click()
      URL.revokeObjectURL(url)
      setMessage('Đã xuất dữ liệu tài khoản.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function deleteData() {
    if (!window.confirm('Xóa tài khoản và toàn bộ dữ liệu yêu thích/lịch sử xem?')) return
    try {
      await accountApi.deleteAccount()
      await logout()
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function deleteComment(commentId) {
    if (!window.confirm('Xóa bình luận này?')) return
    try {
      await accountApi.deleteComment(commentId)
      setComments((current) => current.filter((comment) => comment.id !== commentId))
      setMessage('Đã xóa bình luận.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function formatCommentDate(value) {
    if (!value) return ''
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  }

  const initials = (user?.displayName || 'Bạn').trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
  
  const tabs = [
    { id: 'profile', label: 'Hồ sơ', count: null },
    { id: 'favorites', label: 'Yêu thích', count: favorites.length },
    { id: 'history', label: 'Lịch sử xem', count: history.length },
    { id: 'comments', label: 'Bình luận', count: comments.length },
  ]

  return (
    <div className="auth-shell account-shell">
      <SiteHeader compact />
      <main className="account-page">
        <header className="account-hero">
          <div className="account-avatar" aria-hidden="true">{initials || 'B'}</div>
          <div className="account-identity">
            <span className="eyebrow">Tài khoản cá nhân</span>
            <h1>Xin chào, {user?.displayName || 'bạn'}!</h1>
            <p>{user?.email}</p>
          </div>
        </header>

        <div className="account-layout">
          <nav className="account-tabs" aria-label="Quản lý tài khoản">
            {tabs.map((item) => (
              <button
                type="button"
                key={item.id}
                className={tab === item.id ? 'active' : ''}
                onClick={() => { setTab(item.id); setMessage(''); setError('') }}
              >
                <span>{item.label}</span>
                {item.count !== null && <b>{item.count}</b>}
              </button>
            ))}
          </nav>

          <div className="account-content">
            {(error || message) && (
              <div className="account-feedback">
                {error && <p className="auth-error">{error}</p>}
                {message && <p className="auth-success">{message}</p>}
              </div>
            )}

            {tab === 'profile' && (
              <div className="account-grid">
                <section className="account-panel account-profile-panel">
                  <div className="account-panel-heading">
                    <div><span className="account-panel-kicker">Thông tin</span><h2>Hồ sơ cá nhân</h2></div>
                  </div>
                  <form className="auth-form account-form" onSubmit={saveProfile}>
                    <label className="auth-field">Email
                      <input value={user?.email || ''} disabled />
                    </label>
                    <label className="auth-field">Tên hiển thị
                      <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={50} required />
                    </label>
                    <button className="auth-submit account-primary-action" type="submit" disabled={savingProfile || !displayName.trim()}>
                      {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
                    </button>
                  </form>
                </section>

                <section className="account-panel account-password-panel">
                  <div className="account-panel-heading">
                    <div><span className="account-panel-kicker">Bảo mật</span><h2>Đổi mật khẩu</h2></div>
                  </div>
                  <form className="auth-form account-form account-password-form" onSubmit={savePassword}>
                    <label className="auth-field">Mật khẩu hiện tại
                      <input type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(event) => setPasswords((current) => ({ ...current, currentPassword: event.target.value }))} required />
                      <small aria-hidden="true">&nbsp;</small>
                    </label>
                    <label className="auth-field">Mật khẩu mới
                      <input type="password" autoComplete="new-password" minLength={8} value={passwords.newPassword} onChange={(event) => setPasswords((current) => ({ ...current, newPassword: event.target.value }))} required />
                      <small>Tối thiểu 8 ký tự</small>
                    </label>
                    <button className="auth-submit account-primary-action" type="submit" disabled={savingPassword}>
                      {savingPassword ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
                    </button>
                  </form>
                </section>

                <section className="account-panel account-data-panel">
                  <div className="account-panel-heading">
                    <div><span className="account-panel-kicker">Tài khoản</span><h2>Dữ liệu và phiên đăng nhập</h2></div>
                  </div>
                  <div className="account-actions">
                    <button type="button" className="account-action-export" onClick={exportData}>Xuất dữ liệu</button>
                    <button type="button" className="account-action-logout" onClick={logout}>Đăng xuất</button>
                    <button type="button" className="danger" onClick={deleteData}>Xóa tài khoản</button>
                  </div>
                </section>
              </div>
            )}

            {loading && <section className="account-panel account-loading"><span />Đang tải dữ liệu...</section>}

            {tab === 'favorites' && !loading && (
              <section className="account-panel account-library-panel">
                <div className="account-panel-heading"><div><span className="account-panel-kicker">Thư viện</span><h2>Phim yêu thích</h2></div><b>{favorites.length}</b></div>
                {favorites.length === 0 ? (
                  <div className="account-empty"><strong>Chưa có phim yêu thích</strong><p>Hãy lưu những bộ phim bạn muốn xem lại.</p><Link className="account-empty-link" to="/">Khám phá phim</Link></div>
                ) : (
                  <div className="account-list category-movie-grid">
                    {favorites.map((item) => (
                      <article className="category-movie" key={item.id}>
                        <Link className="category-movie-link" to={`/movie/${item.movieSlug}`}>
                          <div className="category-movie-poster">
                            {item.posterUrl ? <img src={item.posterUrl} alt={`${item.movieTitle || item.movieSlug} áp phích`} loading="lazy" /> : <div className="account-card-placeholder" />}
                            <span className="movie-poster-badge">Đã lưu</span>
                          </div>
                          <div className="category-movie-info">
                            <h2 className="category-movie-title" title={item.movieTitle || item.movieSlug}>{item.movieTitle || item.movieSlug}</h2>
                          </div>
                        </Link>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'history' && !loading && (
              <section className="account-panel account-library-panel">
                <div className="account-panel-heading"><div><span className="account-panel-kicker">Tiếp tục</span><h2>Lịch sử xem</h2></div><b>{history.length}</b></div>
                {history.length === 0 ? (
                  <div className="account-empty"><strong>Chưa có lịch sử xem</strong><p>Các tập phim bạn xem sẽ xuất hiện tại đây.</p><Link className="account-empty-link" to="/">Xem phim ngay</Link></div>
                ) : (
                  <div className="account-list category-movie-grid">
                    {history.map((item) => (
                      <article className="category-movie" key={item.id}>
                        <Link className="category-movie-link" to={`/watch/${item.movieSlug}`}>
                          <div className="category-movie-poster">
                            {item.posterUrl ? <img src={item.posterUrl} alt={`${item.movieTitle || item.movieSlug} áp phích`} loading="lazy" /> : <div className="account-card-placeholder" />}
                            <span className="movie-poster-badge">Đang xem</span>
                          </div>
                          <div className="category-movie-info">
                            <h2 className="category-movie-title" title={item.movieTitle || item.movieSlug}>{item.movieTitle || item.movieSlug}</h2>
                            <p className="category-movie-meta">{item.episodeName || 'Tiếp tục xem'}</p>
                          </div>
                        </Link>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {tab === 'comments' && !loading && (
              <section className="account-panel account-library-panel">
                <div className="account-panel-heading"><div><span className="account-panel-kicker">Thảo luận</span><h2>Lịch sử bình luận</h2></div><b>{comments.length}</b></div>
                {comments.length === 0 ? (
                  <div className="account-empty"><strong>Chưa có bình luận nào</strong><p>Chia sẻ cảm nhận của bạn bên dưới phim yêu thích.</p></div>
                ) : (
                  <div className="account-comment-list">
                    {comments.map((item) => (
                      <article className="account-comment-card movie-comment" key={item.id}>
                        <div className="account-comment-avatar movie-comment-avatar" aria-hidden="true">
                          {(user?.displayName || 'B').trim().charAt(0).toUpperCase()}
                        </div>
                        <div className="account-comment-copy movie-comment-body">
                          <div className="account-comment-meta movie-comment-meta">
                            <strong><Link to={`/movie/${item.movieSlug}`}>{item.movieTitle || item.movieSlug}</Link></strong>
                            {formatCommentDate(item.updatedAt || item.createdAt) && (
                              <time dateTime={item.updatedAt || item.createdAt}>{item.updatedAt ? 'Cập nhật' : 'Đăng'} · {formatCommentDate(item.updatedAt || item.createdAt)}</time>
                            )}
                          </div>
                          <blockquote>{item.content}</blockquote>
                          <div className="account-comment-actions">
                            <Link to={`/movie/${item.movieSlug}`}>Xem phim</Link>
                            <button type="button" className="danger" onClick={() => deleteComment(item.id)}>Xóa</button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
