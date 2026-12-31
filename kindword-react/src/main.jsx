import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './firebase'
import { clearOldResumes } from './lib/files'
import './styles/index.css'

clearOldResumes()

// yoursite.com/admin opens the admin page
if (/\/admin\/?$/.test(location.pathname)) {
  history.replaceState(null, '', location.pathname.replace(/\/admin\/?$/, '/') + '#admin')
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
