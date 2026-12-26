import '@/lib/i18n'
import '@/styles/globals.css'
import { createRoot } from 'react-dom/client'
import faviconUrl from '@/assets/favicon.ico?url'
import App from './app/app'
import { AppProviders } from './app/providers'
import { resolveRoute } from './app/routes'

const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.href = faviconUrl
document.head.append(favicon)

createRoot(document.getElementById('root')!).render(
  <AppProviders>
    <App page={resolveRoute(window.location.pathname)} />
  </AppProviders>,
)
