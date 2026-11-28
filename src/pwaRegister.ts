import { registerSW } from 'virtual:pwa-register'
import { markUpdateReady } from './lib/pwa'

/** How often an open tab asks whether a new version has been deployed. */
const CHECK_MS = 60 * 60 * 1000

export function registerPwa() {
  const update = registerSW({
    onNeedRefresh: () => markUpdateReady(update),
    onRegisteredSW(_url, reg) {
      if (!reg) return
      const check = () => {
        if (navigator.onLine) void reg.update().catch(() => {})
      }
      window.setInterval(check, CHECK_MS)
      // an installed app is often resumed rather than reopened
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check())
    },
  })
}
