import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { AuthProvider } from './accounts/AuthContext'
import { GlobalErrorBoundary } from './errors/GlobalErrorBoundary'
import './styles.css'
import './accounts/styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><GlobalErrorBoundary><AuthProvider><App /></AuthProvider></GlobalErrorBoundary></StrictMode>,
)
