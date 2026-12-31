import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker from '../../sync/src/index'
import { CERTS_URL, fakeEnv, fakeGoogle } from '../../sync/src/fake'

const URL_ = 'https://sync.test'
let server: ReturnType<typeof fakeEnv>
let online = true
const google = fakeGoogle()
let requests: string[] = []
let bodies: string[] = []

/** One device: its own storage and its own copy of the app's modules, talking to the real service code. */
async function device() {
  const mem = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) })
  vi.resetModules()
  const progress = await import('./progress')
  const link = await import('./syncLink')
  const sync = await import('./sync')
  return { progress, sync, link }
}

beforeEach(() => {
  vi.stubEnv('VITE_SYNC_URL', `${URL_}/`)
  server = fakeEnv('https://app.test')
  online = true
  requests = []
  bodies = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url === CERTS_URL) return new Response(JSON.stringify((await google).certs))
    if (!online) throw new TypeError('offline')
    requests.push(init.method!)
    if (init.body) bodies.push(init.body as string)
    return worker.fetch(new Request(url, { method: init.method, body: init.body, headers: { origin: 'https://app.test' } }), server.env)
  })
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function pair() {
  const phone = await device()
  const laptop = await device()
  phone.progress.recordScore('parts', 80)
  laptop.progress.recordScore('knots', 90)
  await phone.sync.startSync()
  expect(await laptop.sync.joinSync(phone.link.getLink()!.code)).toBe('ok')
  await phone.sync.syncNow()
  return { phone, laptop }
}

describe('sync between devices', () => {
  it('joining combines both sides', async () => {
    const { phone, laptop } = await pair()
    for (const d of [phone, laptop]) expect(d.progress.getProgress().best).toEqual({ parts: 80, knots: 90 })
  })
  it('changes on both sides at once all arrive', async () => {
    const { phone, laptop } = await pair()
    phone.progress.recordScore('tides', 70)
    laptop.progress.recordExam(75)
    await Promise.all([phone.sync.syncNow(), laptop.sync.syncNow()])
    await phone.sync.syncNow()
    await laptop.sync.syncNow()
    for (const d of [phone, laptop]) {
      expect(d.progress.getProgress().best.tides).toBe(70)
      expect(d.progress.getProgress().examBest).toBe(75)
    }
  })
  it('asks once and sends nothing when nothing changed', async () => {
    const { phone, laptop } = await pair()
    await laptop.sync.syncNow()
    requests = []
    await phone.sync.syncNow()
    await laptop.sync.syncNow()
    expect(requests).toEqual(['GET', 'GET'])
  })
  it('a reset on one device resets the other', async () => {
    const { phone, laptop } = await pair()
    phone.progress.resetProgress()
    await phone.sync.syncNow()
    await laptop.sync.syncNow()
    await phone.sync.syncNow()
    for (const d of [phone, laptop]) expect(d.progress.getProgress().best).toEqual({})
  })
  it('keeps working offline and catches up', async () => {
    const { phone, laptop } = await pair()
    online = false
    phone.progress.recordScore('tides', 70)
    await phone.sync.syncNow()
    expect(phone.progress.getProgress().best.tides).toBe(70)
    expect(phone.link.getLink()).toBeDefined()
    online = true
    await phone.sync.syncNow()
    await laptop.sync.syncNow()
    expect(laptop.progress.getProgress().best.tides).toBe(70)
  })
  it('deleting the copy ends syncing everywhere and keeps everyone’s progress', async () => {
    const { phone, laptop } = await pair()
    expect(await phone.sync.deleteSynced()).toBe(true)
    laptop.progress.recordScore('tides', 70)
    await laptop.sync.syncNow()
    expect(laptop.link.getLink()).toBeUndefined()
    expect(laptop.progress.getProgress().best).toEqual({ parts: 80, knots: 90, tides: 70 })
    expect([...server.stores.values()].every(s => s.size === 0)).toBe(true)
  })
  it('stopping on one device leaves the others syncing', async () => {
    const { phone, laptop } = await pair()
    phone.sync.stopSync()
    phone.progress.recordScore('tides', 70)
    await phone.sync.syncNow()
    await laptop.sync.syncNow()
    expect(laptop.link.getLink()).toBeDefined()
    expect(laptop.progress.getProgress().best.tides).toBeUndefined()
  })
  it('an unknown code changes nothing', async () => {
    const d = await device()
    d.progress.recordScore('parts', 80)
    expect(await d.sync.joinSync('0'.repeat(20))).toBe('not-found')
    expect(d.link.getLink()).toBeUndefined()
    expect(d.progress.getProgress().best).toEqual({ parts: 80 })
  })
  it('never overwrites a copy written by a newer version of the app', async () => {
    const { phone } = await pair()
    const { deriveKeys, seal } = await import('./syncCrypto')
    const link = phone.link.getLink()!
    const { id, key } = await deriveKeys(link.code)
    const newer = await seal('{"v":2,"p":{}}', key)
    await fetch(`${URL_}/v1/${id}?rev=${link.rev}`, { method: 'POST', body: newer })
    phone.progress.recordScore('tides', 70)
    await phone.sync.syncNow()
    expect((server.stores.get(id)!.get('saved') as { data: string }).data).toBe(newer)
    expect(phone.progress.getProgress().best).toEqual({ parts: 80, knots: 90, tides: 70 })
  })
  it('sends only ciphertext', async () => {
    await pair()
    const { fromB64Url, inflate } = await import('./bytes')
    for (const b of bodies) await expect(inflate(fromB64Url(b)!.slice(12), 1e6)).rejects.toThrow()
  })
})

describe('Google sign-in', () => {
  type Device = Awaited<ReturnType<typeof device>>
  const signIn = async (d: Device, account = '42') => d.sync.connectGoogle(await (await google).forSecret(account, 's'), 's')

  it('two devices signed in to one account sync, with no code typed', async () => {
    const phone = await device()
    const laptop = await device()
    phone.progress.recordScore('parts', 80)
    laptop.progress.recordScore('knots', 90)
    expect(await signIn(phone)).toBe('started')
    expect(await signIn(laptop)).toBe('joined')
    await phone.sync.syncNow()
    for (const d of [phone, laptop]) {
      expect(d.progress.getProgress().best).toEqual({ parts: 80, knots: 90 })
      expect(d.link.getLink()?.google).toBe(true)
    }
  })
  it('two devices signing in at the same moment end up together', async () => {
    const phone = await device()
    const laptop = await device()
    phone.progress.recordScore('parts', 80)
    laptop.progress.recordScore('knots', 90)
    await Promise.all([signIn(phone), signIn(laptop)])
    await phone.sync.syncNow()
    await laptop.sync.syncNow()
    await phone.sync.syncNow()
    for (const d of [phone, laptop]) expect(d.progress.getProgress().best).toEqual({ parts: 80, knots: 90 })
  })
  it('connecting an account keeps the code the devices already use', async () => {
    const { phone, laptop } = await pair()
    const code = phone.link.getLink()!.code
    expect(await signIn(phone)).toBe('connected')
    const tablet = await device()
    expect(await signIn(tablet)).toBe('joined')
    expect([phone, laptop, tablet].map(d => d.link.getLink()!.code)).toEqual([code, code, code])
    expect(tablet.progress.getProgress().best).toEqual({ parts: 80, knots: 90 })
  })
  it('a device on another code moves to the account’s and brings its progress', async () => {
    const { phone } = await pair()
    await signIn(phone)
    const other = await device()
    other.progress.recordScore('tides', 70)
    await other.sync.startSync()
    expect(await signIn(other)).toBe('switched')
    expect(other.link.getLink()!.code).toBe(phone.link.getLink()!.code)
    await phone.sync.syncNow()
    expect(phone.progress.getProgress().best).toEqual({ parts: 80, knots: 90, tides: 70 })
  })
  it('different accounts never meet', async () => {
    const a = await device()
    const b = await device()
    a.progress.recordScore('parts', 80)
    await signIn(a, '1')
    expect(await signIn(b, '2')).toBe('started')
    expect(b.progress.getProgress().best).toEqual({})
  })
  it('works when the first device never managed to send anything', async () => {
    const { stores } = server
    const phone = await device()
    await signIn(phone)
    for (const s of stores.values()) s.delete('saved')
    const laptop = await device()
    laptop.progress.recordScore('knots', 90)
    expect(await signIn(laptop)).toBe('started')
    expect(laptop.link.getLink()!.rev).toBe(1)
  })
  it('a refused or failed sign-in changes nothing', async () => {
    const { phone } = await pair()
    const before = phone.link.getLink()
    expect(await phone.sync.connectGoogle('x.y.z', 's')).toBe('refused')
    online = false
    expect(await signIn(phone)).toBe('offline')
    expect(phone.link.getLink()).toEqual(before)
  })
  it('stays marked as signed in after later syncs', async () => {
    const phone = await device()
    await signIn(phone)
    phone.progress.recordScore('tides', 70)
    await phone.sync.syncNow()
    expect(phone.link.getLink()).toMatchObject({ google: true, rev: 2 })
  })
})

describe('sync codes', () => {
  it('forgives case, spacing and lookalike letters', async () => {
    const { cleanCode, newCode, showCode } = await import('./syncCrypto')
    const code = newCode()
    expect(cleanCode(showCode(code).toLowerCase())).toBe(code)
    expect(cleanCode('oil0-0000-0000-0000-0000')).toBe('01100000000000000000')
    expect(cleanCode('ABC')).toBeUndefined()
  })
})
