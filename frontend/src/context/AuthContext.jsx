import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as accountApi from '../services/accountApi'

const AuthContext = createContext(null)
const REFRESH_STORAGE_KEY = 'pray4movies.refreshToken'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const refreshTimerRef = useRef(null)

  function clearRefreshTimer() {
    if (refreshTimerRef.current) window.clearTimeout(refreshTimerRef.current)
  }

  function storeSession(response) {
    accountApi.setAccessToken(response.accessToken)
    localStorage.setItem(REFRESH_STORAGE_KEY, response.refreshToken)
    setUser(response.user)
  }

  async function refreshSession() {
    const refreshToken = localStorage.getItem(REFRESH_STORAGE_KEY)
    if (!refreshToken) {
      accountApi.setAccessToken('')
      setUser(null)
      return null
    }

    try {
      const response = await accountApi.refreshSession({ refreshToken })
      storeSession(response)
      clearRefreshTimer()
      refreshTimerRef.current = window.setTimeout(refreshSession, 12 * 60 * 1000)
      return response.user
    } catch {
      accountApi.setAccessToken('')
      localStorage.removeItem(REFRESH_STORAGE_KEY)
      setUser(null)
      return null
    }
  }

  useEffect(() => {
    refreshSession().finally(() => setIsLoading(false))
    return clearRefreshTimer
  }, [])

  async function register(payload) {
    const response = await accountApi.registerAccount(payload)
    storeSession(response)
    clearRefreshTimer()
    refreshTimerRef.current = window.setTimeout(refreshSession, 12 * 60 * 1000)
    return response.user
  }

  async function login(payload) {
    const response = await accountApi.loginAccount(payload)
    storeSession(response)
    clearRefreshTimer()
    refreshTimerRef.current = window.setTimeout(refreshSession, 12 * 60 * 1000)
    return response.user
  }

  async function logout() {
    const refreshToken = localStorage.getItem(REFRESH_STORAGE_KEY)
    if (refreshToken) {
      try { await accountApi.logoutSession({ refreshToken }) } catch { /* Clear local state anyway. */ }
    }
    clearRefreshTimer()
    accountApi.setAccessToken('')
    localStorage.removeItem(REFRESH_STORAGE_KEY)
    setUser(null)
  }

  const value = useMemo(() => ({ user, isLoading, register, login, logout, refreshSession }), [user, isLoading])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
