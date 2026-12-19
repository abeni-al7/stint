import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/sofia-sans/400.css'
import '@fontsource/sofia-sans/700.css'
import '@fontsource/sofia-sans/800.css'
import '@fontsource/sofia-sans-condensed/400.css'
import '@fontsource/sofia-sans-condensed/700.css'
import './styles/tokens.css'
import './styles/app.css'
import './styles/print.css'
import { App } from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
