import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'

// yoursite.com/admin opens the admin page
if (/\/admin\/?$/.test(location.pathname)) {
  history.replaceState(null, '', location.pathname.replace(/\/admin\/?$/, '/') + '#admin')
}

const root = createRoot(document.getElementById('root'))

if (import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID) {
  const { default: App } = await (import.meta.env.VITE_APP === 'admin' ? import('./AdminApp') : import('./App'))
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
} else {
  root.render(<p style={{ padding: 40 }}>The Firebase settings are missing. Copy .env.example to .env, fill it in, then build the site again.</p>)
}
