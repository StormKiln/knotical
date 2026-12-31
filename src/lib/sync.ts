/**
 * Device sync engine. The service (sync/) keeps one encrypted copy per code, with a revision number. A device sends its
 * progress against the revision it last saw; if another device wrote in between, the service answers with that newer
 * copy, and this device merges it and tries again. All merging happens here (syncMerge.ts).
 *
 * Progress is always saved on the device first, so being offline only delays the exchange.
 */
import { getProgress, onSaved, parseProgress, updateProgress, type Progress } from './progress'
import { deriveKeys, newCode, open, seal, type Keys } from './syncCrypto'
import { SYNC_URL, getLink, setLink, setStatus, syncAvailable, type SyncLink } from './syncLink'
import { mergeJoining, mergeSynced, shared } from './syncMerge'

/** Changes are gathered for this long, so a run of quiz answers is one request. */
const GATHER_MS = 15_000
/** Coming back to the app checks for news at most this often. */
const RECHECK_MS = 30_000
const TIMEOUT_MS = 20_000
/** Browsers refuse a `keepalive` request (one that outlives the page) with a body over 64 KB. */
const KEEPALIVE_MAX = 60_000

interface Copy {
  rev: number
  data: string
}
type Reply = { kind: 'current' } | { kind: 'copy'; copy: Copy } | { kind: 'saved'; rev: number } | { kind: 'missing' }

let cached: { code: string; keys: Keys } | undefined
async function keysFor(code: string): Promise<Keys> {
  if (cached?.code !== code) cached = { code, keys: await deriveKeys(code) }
  return cached.keys
}

/** The shared progress this tab last knew the service to hold; undefined after a reload, when it is sent again to be sure. */
let stored: string | undefined

async function call(method: string, id: string, query: string, body?: string): Promise<Reply> {
  const res = await fetch(`${SYNC_URL}/v1/${id}${query}`, {
    method,
    ...(body === undefined ? {} : { body, keepalive: body.length <= KEEPALIVE_MAX }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (res.status === 204) return { kind: 'current' }
  if (res.status === 404) return { kind: 'missing' }
  if (!res.ok && res.status !== 409) throw new Error(`sync service: ${res.status}`)
  const d = (await res.json()) as Partial<Copy>
  if (typeof d.rev !== 'number') throw new Error('sync service: unexpected reply')
  return typeof d.data === 'string' ? { kind: 'copy', copy: { rev: d.rev, data: d.data } } : { kind: 'saved', rev: d.rev }
}

class Unreadable extends Error {}

async function read(copy: Copy, key: CryptoKey): Promise<Progress> {
  let d: { v?: unknown; p?: unknown }
  try {
    d = JSON.parse(await open(copy.data, key)) as typeof d
  } catch {
    throw new Unreadable()
  }
  // a newer app wrote this: sending ours back would lose whatever it added
  if (d?.v !== 1) throw new Unreadable()
  return parseProgress(JSON.stringify(d.p ?? null))
}

const write = (text: string, key: CryptoKey) => seal(`{"v":1,"p":${text}}`, key)

async function exchange(link: SyncLink): Promise<void> {
  const { id, key } = await keysFor(link.code)
  // the student may stop syncing, or switch codes, while a request is out
  const mine = () => getLink()?.code === link.code
  let rev = link.rev
  for (let tries = 0; tries < 6; tries++) {
    const now = shared(getProgress())
    const reply = rev > 0 && now === stored ? await call('GET', id, `?have=${rev}`) : await call('POST', id, `?rev=${rev}`, await write(now, key))
    if (!mine()) return
    if (reply.kind === 'missing') return setLink(undefined, 'ended')
    if (reply.kind === 'copy') {
      const remote = await read(reply.copy, key)
      if (!mine()) return
      rev = reply.copy.rev
      stored = shared(remote)
      const merged = mergeSynced(getProgress(), remote)
      if (shared(merged) !== shared(getProgress())) quietly(() => updateProgress(p => mergeSynced(p, remote)))
    } else if (reply.kind === 'saved') {
      rev = reply.rev
      stored = now
    }
    setLink({ code: link.code, rev, at: Date.now() })
    if (shared(getProgress()) === stored) return
  }
}

let timer: ReturnType<typeof setTimeout> | undefined
let running: Promise<void> | undefined
let lastRun = 0
let applying = false

/** Writes that come from the sync itself are not news to send. */
function quietly(fn: () => void) {
  applying = true
  try {
    fn()
  } finally {
    applying = false
  }
}

/** Exchange with the service now. Never throws: the outcome is in the sync status. */
export function syncNow(): Promise<void> {
  clearTimeout(timer)
  timer = undefined
  if (running) return running
  const link = getLink()
  if (!link || !syncAvailable()) return Promise.resolve()
  lastRun = Date.now()
  setStatus('syncing')
  running = exchange(link)
    .then(
      () => getLink() && setStatus('idle'),
      e => void setStatus(e instanceof Unreadable ? 'unreadable' : 'offline'),
    )
    .then(() => {
      running = undefined
    })
  return running
}

function schedule() {
  if (applying || !getLink()) return
  timer ??= setTimeout(() => void syncNow(), GATHER_MS)
}

/** Start syncing from this device, under a new code. */
export async function startSync(): Promise<void> {
  await running // one still finishing for a code this device just left
  stored = undefined
  setLink({ code: newCode(), rev: 0 }, 'idle')
  await syncNow()
}

export type JoinResult = 'ok' | 'not-found' | 'unreadable' | 'offline'

/** Join the devices already using `code`. Nothing changes here unless it works. */
export async function joinSync(code: string): Promise<JoinResult> {
  await running
  try {
    const { id, key } = await keysFor(code)
    const reply = await call('GET', id, '')
    if (reply.kind !== 'copy') return 'not-found'
    const remote = await read(reply.copy, key)
    stored = shared(remote)
    quietly(() => updateProgress(p => mergeJoining(p, remote)))
    setLink({ code, rev: reply.copy.rev, at: Date.now() }, 'idle')
    await syncNow()
    return 'ok'
  } catch (e) {
    return e instanceof Unreadable ? 'unreadable' : 'offline'
  }
}

/** Leave the group. Progress stays on this device, and the other devices carry on. */
export function stopSync() {
  clearTimeout(timer)
  timer = undefined
  stored = undefined
  setLink(undefined, 'idle')
}

/** Delete the stored copy, which ends syncing for every device; each keeps its own progress. False if it couldn't. */
export async function deleteSynced(): Promise<boolean> {
  const link = getLink()
  if (!link) return true
  try {
    await running
    await call('DELETE', (await keysFor(link.code)).id, '')
  } catch {
    return false
  }
  stopSync()
  return true
}

let installed = false
/** Sync now, then after changes, on leaving, on returning and on reconnecting. Safe to call more than once. */
export function installSync() {
  if (installed) return
  installed = true
  onSaved(schedule)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (timer !== undefined) void syncNow()
    } else if (Date.now() - lastRun > RECHECK_MS) void syncNow()
  })
  window.addEventListener('online', () => void syncNow())
  void syncNow()
}
