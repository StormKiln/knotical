import { useSyncExternalStore } from 'react'

/**
 * PWA state kept apart from the service-worker registration (src/pwaRegister.ts) so it can be tested:
 * a tiny store for "a new version is waiting", plus the iOS "Add to Home Screen" hint rules.
 */

type Apply = (reloadPage?: boolean) => Promise<void>

let waiting = false
let apply: Apply | null = null
const listeners = new Set<() => void>()

const emit = () => listeners.forEach(l => l())

/** Called when the service worker has installed a new version and is waiting to take over. */
export function markUpdateReady(applyUpdate: Apply) {
  apply = applyUpdate
  waiting = true
  emit()
}

/** Dismiss the toast for now; the update is still applied on the next full load. */
export function dismissUpdate() {
  waiting = false
  emit()
}

/** Activate the waiting worker and reload onto the new version. Returns false when nothing is waiting. */
export function applyUpdate(): boolean {
  if (!apply) return false
  void apply(true)
  return true
}

/** For the stale-chunk fallback: true when a pending update was applied (it reloads the page itself). */
export function applyPendingUpdate(): boolean {
  return waiting && applyUpdate()
}

export function useUpdateReady(): boolean {
  return useSyncExternalStore(
    cb => {
      listeners.add(cb)
      return () => void listeners.delete(cb)
    },
    () => waiting,
    () => false,
  )
}

/** Test hook. */
export function resetPwaState() {
  waiting = false
  apply = null
  emit()
}

const HINT_KEY = 'knotical:ios-install-hint'

export type HintEnv = {
  userAgent: string
  platform?: string
  maxTouchPoints?: number
  /** `navigator.standalone` (iOS) or the display-mode media query: already installed. */
  standalone: boolean
}

/** iPhone/iPad Safari, the only place with no install prompt of its own. Other iOS browsers are excluded. */
export function isIosSafari({ userAgent, platform = '', maxTouchPoints = 0 }: HintEnv): boolean {
  // iPadOS 13+ reports itself as a Mac, but with a touch screen
  const ios = /iPad|iPhone|iPod/.test(userAgent) || (platform === 'MacIntel' && maxTouchPoints > 1)
  return ios && /Safari\//.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(userAgent)
}

export function shouldShowInstallHint(env: HintEnv, dismissed: boolean): boolean {
  return !dismissed && !env.standalone && isIosSafari(env)
}

export function isHintDismissed(storage: Pick<Storage, 'getItem'> | null): boolean {
  try {
    return storage?.getItem(HINT_KEY) === '1'
  } catch {
    return false
  }
}

export function rememberHintDismissed(storage: Pick<Storage, 'setItem'> | null) {
  try {
    storage?.setItem(HINT_KEY, '1')
  } catch {
    /* blocked: the hint simply reappears next visit */
  }
}
