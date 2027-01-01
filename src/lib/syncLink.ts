/**
 * Whether this device is synced, and how the last sync went. Kept apart from the engine (sync.ts) so the home page can
 * show it without loading the engine.
 */
import { useSyncExternalStore } from 'react'

/** The service's address (see README, "Device sync"). Empty: the feature is switched off and nothing mentions it. */
export const SYNC_URL: string = (import.meta.env.VITE_SYNC_URL ?? '').replace(/\/+$/, '')
export const syncAvailable = () => SYNC_URL !== ''

export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
/** Empty client ID: no Google button, and syncing is by code only. */
export const googleAvailable = () => syncAvailable() && GOOGLE_CLIENT_ID !== ''

export interface SyncLink {
  code: string
  /** revision of the stored copy this device last saw; 0 = not created yet */
  rev: number
  /** the code is kept for the student's Google account, so another device can get it by signing in */
  google?: true
  /** when this device last finished a sync (epoch ms) */
  at?: number
}
export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'unreadable' | 'ended'
interface SyncView {
  link?: SyncLink
  status: SyncStatus
}

const KEY = 'knotical:sync:v1'

function parseLink(raw: string | null): SyncLink | undefined {
  try {
    const d = JSON.parse(raw ?? 'null') as Partial<SyncLink> | null
    if (typeof d?.code !== 'string' || !/^[0-9A-Z]{20}$/.test(d.code) || !Number.isInteger(d.rev)) return undefined
    return { code: d.code, rev: d.rev as number, ...(d.google === true ? { google: true as const } : {}), ...(typeof d.at === 'number' ? { at: d.at } : {}) }
  } catch {
    return undefined
  }
}

function load(): SyncLink | undefined {
  try {
    return parseLink(localStorage.getItem(KEY))
  } catch {
    return undefined
  }
}

let view: SyncView = { link: load(), status: 'idle' }
const listeners = new Set<() => void>()
const show = (next: SyncView) => {
  view = next
  listeners.forEach(l => l())
}

// another tab started, stopped or finished a sync
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', e => {
    if (e.key === KEY) show({ ...view, link: parseLink(e.newValue) })
  })
}

export const getLink = () => view.link
export const setStatus = (status: SyncStatus) => show({ ...view, status })

export function setLink(link: SyncLink | undefined, status: SyncStatus = view.status) {
  try {
    if (link) localStorage.setItem(KEY, JSON.stringify(link))
    else localStorage.removeItem(KEY)
  } catch {
    /* storage unavailable: synced for this visit only */
  }
  show({ link, status })
}

export const useSync = (): SyncView =>
  useSyncExternalStore(
    l => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => view,
  )
