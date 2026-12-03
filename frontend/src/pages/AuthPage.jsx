import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import SiteHeader from '../components/SiteHeader'
import { useAuth } from '../context/AuthContext'
import './AuthPage.css'

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register'
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ displayName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      if (isRegister) await register(form)
      else await login({ email: form.email, password: form.password })
      const destination = location.state?.from || '/account'
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(requestError.data?.message || requestError.message || 'Unable to continue.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="auth-shell">
      <SiteHeader compact />
      <main className="auth-page">
        <div className="auth-copy">
          <span className="eyebrow">Tài khoản Pray4Movies</span>
          <h1>{isRegister ? 'Tạo tài khoản của bạn.' : 'Tiếp tục xem phim.'}</h1>
          <p>Lưu phim yêu thích, theo dõi lịch sử xem và quản lý tài khoản của bạn trên mọi thiết bị.</p>
        </div>
        <section className="auth-card">
          <h2>{isRegister ? 'Đăng ký' : 'Đăng nhập'}</h2>
          <form className="auth-form" onSubmit={submit}>
            {error && <p className="auth-error">{error}</p>}
            {isRegister && (
              <label className="auth-field">
                Tên hiển thị
                <input name="displayName" value={form.displayName} onChange={updateField} autoComplete="name" required />
              </label>
            )}
            <label className="auth-field">
              Email
              <input name="email" type="email" value={form.email} onChange={updateField} autoComplete="email" required />
            </label>
            <label className="auth-field">
              Mật khẩu
              <input name="password" type="password" value={form.password} onChange={updateField} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={8} required />
            </label>
            <button className="auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Đang xử lý...' : isRegister ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
          </form>
          <p className="auth-switch">
            {isRegister ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Đăng nhập' : 'Đăng ký'}</Link>
          </p>
        </section>
      </main>
    </div>
  )
}
