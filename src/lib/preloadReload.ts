const KEY = 'knotical:preload-reload'
/** URL fallback marker, used when sessionStorage is blocked. */
const PARAM = '_r'
/** A second failure within this window is a real outage, not a stale deploy: don't reload again. */
const WINDOW_MS = 60_000

type Store = Pick<Storage, 'getItem' | 'setItem'>

/** The reload timestamp carried in the query string (`?_r=<ms>`), or 0. */
export function markerFromSearch(search: string): number {
  return Number(new URLSearchParams(search).get(PARAM)) || 0
}

/**
 * After a deploy the old hashed chunks are gone, so a lazy import in a tab opened before it fails.
 * Reload once to pick up the new index.html; a timestamp stops a reload loop if the chunk is still
 * missing afterwards (the error boundary then shows a message instead).
 *
 * The timestamp lives in sessionStorage. Where that is blocked it travels in the URL instead
 * (`?_r=<ms>`, before the hash, so HashRouter is unaffected): `reload` is then called with the
 * new marker and must navigate to a URL carrying it.
 */
export function reloadOnce(reload: (marker?: number) => void, storage: Store | null, now = Date.now(), search = ''): boolean {
  try {
    if (!storage) throw new Error('no storage')
    const last = Number(storage.getItem(KEY))
    if (last && now - last < WINDOW_MS) return false
    storage.setItem(KEY, String(now))
    // the write can succeed without sticking in some blocked modes: confirm, else use the URL
    if (storage.getItem(KEY) !== String(now)) throw new Error('storage does not persist')
  } catch {
    const last = markerFromSearch(search)
    if (last && now - last < WINDOW_MS) return false
    reload(now)
    return true
  }
  reload()
  return true
}

/**
 * `applyPendingUpdate` is the service-worker hook: precached chunks should never go stale, but if one
 * fails while a new version is waiting, activating that version beats a plain reload (which would be
 * answered by the old worker's old index.html). It reloads the page itself.
 */
export function installPreloadReload(applyPendingUpdate: () => boolean = () => false) {
  // drop the marker from the address bar once it can no longer matter
  if (markerFromSearch(window.location.search)) {
    window.setTimeout(() => {
      const u = new URL(window.location.href)
      u.searchParams.delete(PARAM)
      window.history.replaceState(window.history.state, '', u)
    }, WINDOW_MS)
  }
  window.addEventListener('vite:preloadError', e => {
    if (applyPendingUpdate()) {
      e.preventDefault()
      return
    }
    let storage: Storage | null = null
    try {
      storage = window.sessionStorage
    } catch {
      /* blocked */
    }
    const go = (marker?: number) => {
      if (marker === undefined) return window.location.reload()
      const u = new URL(window.location.href)
      u.searchParams.set(PARAM, String(marker))
      window.location.replace(u)
    }
    if (reloadOnce(go, storage, Date.now(), window.location.search)) e.preventDefault()
  })
}
