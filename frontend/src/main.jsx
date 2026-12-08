import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import BackendWakeGate from './components/BackendWakeGate'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <BackendWakeGate>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BackendWakeGate>
    </BrowserRouter>
  </StrictMode>,
)
