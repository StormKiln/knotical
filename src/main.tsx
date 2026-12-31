import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// latin only: it covers the French accents in the course (é è à ç œ); latin-ext and vietnamese were never used
import '@fontsource/newsreader/latin-400.css'
import '@fontsource/newsreader/latin-400-italic.css'
import '@fontsource/newsreader/latin-600.css'
import '@fontsource/newsreader/latin-600-italic.css'
import '@fontsource/ibm-plex-sans-condensed/latin-400.css'
import '@fontsource/ibm-plex-sans-condensed/latin-500.css'
import '@fontsource/ibm-plex-sans-condensed/latin-600.css'
import '@fontsource/ibm-plex-sans-condensed/latin-700.css'
import './fonts.css'
import './styles.css'
import './lights.css'
import './set.css'
import './explainers.css'
import './gear.css'
import './kit.css'
import './offscreen.css'
import './feedback.css'
import './no-motion.css'
import App from './App'
import { installLabelFloor } from './lib/labelFloor'
import { installPreloadReload } from './lib/preloadReload'
import { applyPendingUpdate } from './lib/pwa'
import { registerPwa } from './pwaRegister'
import { pauseOffscreenCss } from './lib/offscreenCss'
import { catchGoogleReply } from './lib/googleReply'
import { getLink, syncAvailable } from './lib/syncLink'

catchGoogleReply()
installPreloadReload(applyPendingUpdate)
registerPwa()
// only students who sync pay for the engine
if (syncAvailable() && getLink()) void import('./lib/sync').then(m => m.installSync()).catch(() => {})

const root = document.getElementById('root')!
pauseOffscreenCss(root)
installLabelFloor(root)

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
