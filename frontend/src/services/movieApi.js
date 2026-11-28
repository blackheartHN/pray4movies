export const API_BASE_URL = 'http://localhost:5180'

async function getJson(path, signal) {
  const response = await fetch(`${API_BASE_URL}${path}`, { signal })
  if (!response.ok) throw new Error(`Request failed: ${response.status}`)
  return response.json()
}

export function getLatestMovies(page = 1, signal) {
  return getJson(`/api/movies/latest?page=${page}`, signal)
}

export function getCategories(signal) {
  return getJson('/api/categories', signal)
}

export function getMoviesByCategory(categorySlug, page = 1, signal) {
  return getJson(`/api/movies/category/${encodeURIComponent(categorySlug)}?page=${page}`, signal)
}

export function getMovieDetail(movieSlug, signal) {
  return getJson(`/api/movies/${encodeURIComponent(movieSlug)}`, signal)
}

export function searchMovies(keyword, page = 1, limit = 24, signal) {
  return getJson(
    `/api/movies/search?keyword=${encodeURIComponent(keyword)}&page=${page}&limit=${limit}`,
    signal,
  )
}
