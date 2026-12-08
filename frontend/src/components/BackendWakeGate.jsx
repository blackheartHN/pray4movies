import { useCallback, useEffect, useRef, useState } from 'react'
import AppBootLoader from './AppBootLoader'
import { checkBackendHealth, warmBackend } from '../services/movieApi'

const MIN_SPLASH_MS = 600
const RETRY_INTERVAL_MS = 3000
const MAX_WAIT_MS = 90 * 1000
const WARMUP_TIMEOUT_MS = 15000

export default function BackendWakeGate({ children }) {
  const [phase, setPhase] = useState('waking')
  const [attempt, setAttempt] = useState(0)
  const phaseRef = useRef('waking')
  const startedAtRef = useRef(0)
  const splashShownAtRef = useRef(0)

  const updatePhase = useCallback((next) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  useEffect(() => {
    if (phaseRef.current !== 'waking') return undefined

    if (!startedAtRef.current) startedAtRef.current = Date.now()
    if (!splashShownAtRef.current) splashShownAtRef.current = Date.now()

    let cancelled = false
    let retryTimer = null
    let readyTimer = null
    const controller = new AbortController()

    const attemptWake = async () => {
      const healthy = await checkBackendHealth(controller.signal)
      if (cancelled) return

      if (!healthy) {
        if (Date.now() - startedAtRef.current >= MAX_WAIT_MS) {
          updatePhase('error')
          return
        }
        retryTimer = window.setTimeout(attemptWake, RETRY_INTERVAL_MS)
        return
      }

      // Health only proves the process is up; make a real data round-trip so the
      // first page render does not land on a still-cold backend.
      await warmBackend(controller.signal, WARMUP_TIMEOUT_MS)
      if (cancelled) return

      const visibleFor = splashShownAtRef.current ? Date.now() - splashShownAtRef.current : 0
      readyTimer = window.setTimeout(() => {
        if (!cancelled) updatePhase('ready')
      }, Math.max(0, MIN_SPLASH_MS - visibleFor))
    }

    attemptWake()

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
