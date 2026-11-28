const KEY = 'knotical:preload-reload'
/** A second failure within this window is a real outage, not a stale deploy: don't reload again. */
const WINDOW_MS = 60_000

/**
 * After a deploy the old hashed chunks are gone, so a lazy import in a tab opened before it fails.
 * Reload once to pick up the new index.html; the sessionStorage timestamp stops a reload loop
 * if the chunk is still missing afterwards (the error boundary then shows a message instead).
 */
export function reloadOnce(reload: () => void, storage: Pick<Storage, 'getItem' | 'setItem'> | null, now = Date.now()): boolean {
  try {
    const last = Number(storage?.getItem(KEY))
    if (last && now - last < WINDOW_MS) return false
    storage?.setItem(KEY, String(now))
  } catch {
    // storage blocked: reload at most once per page load by not retrying (see below)
    return false
  }
  reload()
  return true
}

export function installPreloadReload() {
  window.addEventListener('vite:preloadError', e => {
    let storage: Storage | null = null
    try {
      storage = window.sessionStorage
    } catch {
      /* blocked */
    }
    if (reloadOnce(() => window.location.reload(), storage)) e.preventDefault()
  })
}
