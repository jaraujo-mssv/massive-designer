import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { router } from './router'
import './styles/index.css'

// A tab opened before a deploy still asks for the old build's chunks, which the deploy removed ("error loading
// dynamically imported module"). Reload to get the new build, but only once in 10 s, so a chunk that's really broken
// shows its error instead of reloading forever.
window.addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('preload-reload') ?? 0)
  if (Date.now() - last < 10_000) return
  sessionStorage.setItem('preload-reload', String(Date.now()))
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />)
