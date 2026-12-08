import logoUrl from '../assets/logo.png'
import './AppBootLoader.css'

export default function AppBootLoader({ state = 'waking', onRetry }) {
  if (state === 'checking') {
    return <div className="boot-loader boot-loader--quiet" aria-hidden="true" />
  }

  const isError = state === 'error'

  return (
    <div className="boot-loader" role={isError ? 'alert' : 'status'} aria-live="polite">
      <div className="boot-loader-panel">
        <img className="boot-loader-logo" src={logoUrl} alt="Pray4Movies" width="1200" height="207" />
        <div className="boot-loader-status">
          {isError ? (
            <>
              <p className="boot-loader-text boot-loader-text--error">Could not reach the server.</p>
              <button className="boot-loader-retry" type="button" onClick={onRetry}>
                Retry
              </button>
            </>
          ) : (
            <>
              <span className="boot-loader-spinner" aria-hidden="true" />
              <p className="boot-loader-text">Loading...</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
