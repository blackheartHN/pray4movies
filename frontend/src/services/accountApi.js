import { API_BASE_URL } from './movieApi'

let accessToken = ''

export function setAccessToken(token) {
  accessToken = token || ''
}

export function getAccessToken() {
  return accessToken
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {})
  if (options.body) headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  const text = await response.text()
  let data = null
  if (text) {
    try { data = JSON.parse(text) } catch { data = text }
  }
  if (!response.ok) {
    const error = new Error(data?.message || `Request failed: ${response.status}`)
    error.status = response.status
    error.data = data
    throw error
  }
  return data
}

export function registerAccount(payload) {
  return request('/api/account/register', { method: 'POST', body: JSON.stringify(payload) })
}

export function loginAccount(payload) {
  return request('/api/account/login', { method: 'POST', body: JSON.stringify(payload) })
}

export function refreshSession(payload) {
  return request('/api/account/refresh', { method: 'POST', body: JSON.stringify(payload) })
}

export function logoutSession(payload) {
  return request('/api/account/logout', { method: 'POST', body: JSON.stringify(payload) })
}

export function getCurrentUser() {
  return request('/api/account/me')
}

export function updateProfile(payload) {
  return request('/api/account/profile', { method: 'PUT', body: JSON.stringify(payload) })
}

export function changePassword(payload) {
  return request('/api/account/password', { method: 'PUT', body: JSON.stringify(payload) })
}

export function exportAccount() {
  return request('/api/account/export')
}

export function deleteAccount() {
  return request('/api/account', { method: 'DELETE' })
}

export function getFavorites() {
  return request('/api/account/favorites')
}

export function isFavorite(movieSlug) {
  return request(`/api/account/favorites/${encodeURIComponent(movieSlug)}`)
}

export function addFavorite(payload) {
  return request(`/api/account/favorites/${encodeURIComponent(payload.movieSlug)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function removeFavorite(movieSlug) {
  return request(`/api/account/favorites/${encodeURIComponent(movieSlug)}`, { method: 'DELETE' })
}

export function getWatchHistory() {
  return request('/api/account/history')
}

export function updateWatchHistory(payload) {
  return request('/api/account/history', { method: 'PUT', body: JSON.stringify(payload) })
}

export function getMovieComments(movieSlug, page = 1, pageSize = 20) {
  return request(`/api/movies/${encodeURIComponent(movieSlug)}/comments?page=${page}&pageSize=${pageSize}`)
}

export function getCommentReplies(movieSlug, commentId, page = 1, pageSize = 20) {
  return request(`/api/movies/${encodeURIComponent(movieSlug)}/comments/${commentId}/replies?page=${page}&pageSize=${pageSize}`)
}

export function createComment(movieSlug, payload) {
  return request(`/api/movies/${encodeURIComponent(movieSlug)}/comments`, { method: 'POST', body: JSON.stringify(payload) })
}

export function getAccountComments(page = 1, pageSize = 50) {
  return request(`/api/account/comments?page=${page}&pageSize=${pageSize}`)
}

export function updateComment(commentId, content) {
  return request(`/api/account/comments/${commentId}`, { method: 'PUT', body: JSON.stringify({ content }) })
}

export function deleteComment(commentId) {
  return request(`/api/account/comments/${commentId}`, { method: 'DELETE' })
}
