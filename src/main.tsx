import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import './theme/appearance.css'
import './theme/swiss.css'
import './theme/puppy.css'
import { initializeAppearance } from './theme/appearance'

initializeAppearance()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
