import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { Analytics } from '@vercel/analytics/react'
import App from './app/App'
import { redactPageUrl } from './app/analytics'
import './styles/global.css'
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      {import.meta.env.VERCEL && <Analytics beforeSend={redactPageUrl} />}
    </BrowserRouter>
  </StrictMode>,
)
