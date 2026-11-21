import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted fonts (bundled by Vite; no CDN). Manrope: OFL-1.1. JetBrains Mono: OFL-1.1.
import '@fontsource-variable/manrope'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/600.css'
import './ui/tokens.css' // Kiro's original tokens (kept; Opus theme overrides follow)
import './ui/styles/theme.css'
import './ui/styles/components.css'
import './ui/styles/pages.css'
import './ui/specimens/specimens.css'
import App from './ui/App.js'

const root = document.getElementById('root')
if (!root) throw new Error('Root element not found')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
