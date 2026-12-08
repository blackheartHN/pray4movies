import { useCallback, useEffect, useRef, useState } from 'react'
import AppBootLoader from './AppBootLoader'
import { checkBackendHealth } from '../services/movieApi'

const AWAKE_STORAGE_KEY = 'pray4movies.backendAwakeAt'
const AWAKE_TTL_MS = 5 * 60 * 1000
const FAST_READY_MS = 1000
const MIN_SPLASH_MS = 600
const RETRY_INTERVAL_MS = 3000
const MAX_WAIT_MS = 90 * 1000

function isRecentlyAwake() {
  try {
    const awakeAt = Number(window.sessionStorage.getItem(AWAKE_STORAGE_KEY))
    return Number.isFinite(awakeAt) && awakeAt > 0 && Date.now() - awakeAt < AWAKE_TTL_MS
  } catch {
    return false
  }
}

function markAwake() {
  try {
    window.sessionStorage.setItem(AWAKE_STORAGE_KEY, String(Date.now()))
  } catch {
    // Ignore storage failures (private mode, disabled storage).
  }
}

export default function BackendWakeGate({ children }) {
  const [phase, setPhase] = useState(() => (isRecentlyAwake() ? 'ready' : 'checking'))
  const [attempt, setAttempt] = useState(0)
  const phaseRef = useRef(phase)
  const startedAtRef = useRef(0)
  const splashShownAtRef = useRef(0)

  const updatePhase = useCallback((next) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  useEffect(() => {
    if (phaseRef.current !== 'checking') return undefined
    const timer = window.setTimeout(() => {
      if (phaseRef.current !== 'checking') return
      splashShownAtRef.current = Date.now()
      updatePhase('waking')
    }, FAST_READY_MS)
    return () => window.clearTimeout(timer)
  }, [updatePhase])

  useEffect(() => {
    if (phaseRef.current !== 'checking' && phaseRef.current !== 'waking') return undefined

    if (!startedAtRef.current) startedAtRef.current = Date.now()

    let cancelled = false
    let retryTimer = null
    let readyTimer = null
    const controller = new AbortController()

    const attemptHealthCheck = async () => {
      const healthy = await checkBackendHealth(controller.signal)
      if (cancelled) return

      if (!healthy) {
        if (Date.now() - startedAtRef.current >= MAX_WAIT_MS) {
          updatePhase('error')
          return
        }
        retryTimer = window.setTimeout(attemptHealthCheck, RETRY_INTERVAL_MS)
        return
      }

      markAwake()

      if (phaseRef.current === 'checking') {
        updatePhase('ready')
        return
      }

      const visibleFor = splashShownAtRef.current ? Date.now() - splashShownAtRef.current : 0
      readyTimer = window.setTimeout(() => {
        if (!cancelled) updatePhase('ready')
      }, Math.max(0, MIN_SPLASH_MS - visibleFor))
    }

    attemptHealthCheck()

    return () => {
      cancelled = true
      controller.abort()
      window.clearTimeout(retryTimer)
      window.clearTimeout(readyTimer)
    }
  }, [attempt, updatePhase])

  const handleRetry = useCallback(() => {
    startedAtRef.current = Date.now()
    splashShownAtRef.current = Date.now()
    updatePhase('waking')
    setAttempt((value) => value + 1)
  }, [updatePhase])

  if (phase === 'ready') return children

  return <AppBootLoader state={phase} onRetry={handleRetry} />
}
