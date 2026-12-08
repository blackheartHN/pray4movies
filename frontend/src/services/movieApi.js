export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || ''

async function getJson(path, signal) {
  const response = await fetch(`${API_BASE_URL}${path}`, { signal })
  if (!response.ok) throw new Error(`Request failed: ${response.status}`)
  return response.json()
}

export async function checkBackendHealth(signal, timeoutMs = 8000) {
  const controller = new AbortController()
  const abortCheck = () => controller.abort()
  const timeoutId = window.setTimeout(abortCheck, timeoutMs)

  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', abortCheck, { once: true })
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      signal: controller.signal,
      cache: 'no-store',
    })
    return response.ok
  } catch {
    return false
  } finally {
    window.clearTimeout(timeoutId)
    if (signal) signal.removeEventListener('abort', abortCheck)
  }
}

const HOMEPAGE_PREFETCH_TTL_MS = 90 * 1000
let homepagePrefetch = null

// Peek at a successful warmup payload without clearing it (safe to call during render).
export function peekHomepagePrefetch() {
  if (!homepagePrefetch) return null
  if (Date.now() - homepagePrefetch.at > HOMEPAGE_PREFETCH_TTL_MS) {
    homepagePrefetch = null
    return null
  }
  return homepagePrefetch.data
}

// Read the warmup payload once so a page never issues the same request again.
export function consumeHomepagePrefetch() {
  const data = peekHomepagePrefetch()
  if (data) homepagePrefetch = null
  return data
}

// Warm the data path (not just /api/health) so the first page render is not cold.
// Always resolves and never throws; a failed warmup must not block the app.
export async function warmBackend(signal, timeoutMs = 15000) {
  const controller = new AbortController()
  const abortWarmup = () => controller.abort()
  const timeoutId = window.setTimeout(abortWarmup, timeoutMs)

  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', abortWarmup, { once: true })
  }

  try {
    const [latestResult] = await Promise.allSettled([
      getLatestMovies(1, controller.signal),
      getCategories(controller.signal),
      getCountries(controller.signal),
    ])

    if (latestResult.status === 'fulfilled' && Array.isArray(latestResult.value)) {
      homepagePrefetch = { data: latestResult.value, at: Date.now() }
      return true
    }
    return false
  } catch {
    return false
  } finally {
    window.clearTimeout(timeoutId)
    if (signal) signal.removeEventListener('abort', abortWarmup)
  }
}

export function getLatestMovies(page = 1, signal) {
  return getJson(`/api/movies/latest?page=${page}`, signal)
}

export function getTrendingMovies(signal) {
  return getJson('/api/movies/trending', signal)
}

export function getCategories(signal) {
  return getJson('/api/categories', signal)
}

export function getCountries(signal) {
  return getJson('/api/countries', signal)
}

export function getMoviesByCategory(categorySlug, page = 1, signal) {
  return getJson(`/api/movies/category/${encodeURIComponent(categorySlug)}?page=${page}`, signal)
}

export function getMoviesByCountry(countrySlug, page = 1, signal) {
  return getJson(`/api/movies/country/${encodeURIComponent(countrySlug)}?page=${page}`, signal)
}

export function getSeriesMovies(page = 1, signal) {
  return getJson(`/api/movies/phim-bo?page=${page}`, signal)
}

export function getSingleMovies(page = 1, signal) {
  return getJson(`/api/movies/phim-le?page=${page}`, signal)
}

export function getTvShows(page = 1, signal) {
  return getJson(`/api/movies/tv-shows?page=${page}`, signal)
}

export function getAnimationMovies(page = 1, signal) {
  return getJson(`/api/movies/hoat-hinh?page=${page}`, signal)
}

export function getTheaterMovies(page = 1, signal) {
  return getJson(`/api/movies/phim-chieu-rap?page=${page}`, signal)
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
