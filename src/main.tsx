import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/newsreader/400.css'
import '@fontsource/newsreader/400-italic.css'
import '@fontsource/newsreader/600.css'
import '@fontsource/newsreader/600-italic.css'
import '@fontsource/ibm-plex-sans-condensed/400.css'
import '@fontsource/ibm-plex-sans-condensed/500.css'
import '@fontsource/ibm-plex-sans-condensed/600.css'
import '@fontsource/ibm-plex-sans-condensed/700.css'
import './styles.css'
import './lights.css'
import './explainers.css'
import './gear.css'
import './kit.css'
import App from './App'
import { installLabelFloor } from './lib/labelFloor'
import { installPreloadReload } from './lib/preloadReload'
import { applyPendingUpdate } from './lib/pwa'
import { registerPwa } from './pwaRegister'

installPreloadReload(applyPendingUpdate)
registerPwa()

const root = document.getElementById('root')!
installLabelFloor(root)

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
