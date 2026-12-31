/**
 * Device sync for Knotical: one small encrypted blob per sync id, with a revision number.
 *
 * The app encrypts before it sends and derives the id from the student's code (src/lib/syncCrypto.ts), so this
 * service cannot merge anything: devices do that and write the result back. For students who only use a code it never
 * sees the code either. For those who sign in with Google it keeps their code, so whoever runs it could read their
 * progress; public/privacy.html says so.
 *
 *   GET    /v1/<id>?have=<rev>   200 {rev,data} | 204 already have it | 404 nothing stored
 *   POST   /v1/<id>?rev=<rev>    200 {rev} | 409 {rev,data} someone wrote first | 404 deleted since (rev 0 creates)
 *   DELETE /v1/<id>              204
 *   POST   /v1/google            200 {code} the sync code kept for a Google account (see `google` below)
 *
 * The POST body is text/plain and there are no custom headers, so browsers skip the CORS preflight: one sync is one
 * request against the free plan's daily allowance.
 */
import { sha256, verifyGoogle } from './google'
import { KEEP_MS, MAX_BODY, MAX_OWNERS } from './limits'

interface Storage {
  get<T>(key: string): Promise<T | undefined>
  put(key: string, value: unknown): Promise<void>
  deleteAll(): Promise<void>
  setAlarm(at: number): Promise<void>
  deleteAlarm(): Promise<void>
}
interface Stub {
  fetch(req: Request): Promise<Response>
}
interface Namespace {
  idFromName(name: string): unknown
  get(id: unknown): Stub
}
export interface Env {
  ALLOWED_ORIGINS: string
  GOOGLE_CLIENT_ID: string
  /** only for running against a stand-in for Google */
  GOOGLE_CERTS_URL?: string
  BOXES: Namespace
  ACCOUNTS: Namespace
}
const stub = (ns: Namespace, name: string) => ns.get(ns.idFromName(name))
interface Saved {
  rev: number
  data: string
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const empty = (status: number) => new Response(null, { status })
const revParam = (v: string | null) => (v !== null && /^\d{1,12}$/.test(v) ? Number(v) : undefined)

/** Body text, or undefined once it passes the limit (without buffering the rest). */
async function readLimited(req: Request): Promise<string | undefined> {
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return undefined
  if (!req.body) return ''
  const reader = req.body.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let out = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return out + decoder.decode()
    size += value.length
    if (size > MAX_BODY) {
      await reader.cancel()
      return undefined
    }
    out += decoder.decode(value, { stream: true })
  }
}

/** One student's stored copy. Everything for one id runs in one object, so check-then-write cannot race. */
export class Box {
  #storage: Storage
  #env: Env
  constructor(state: { storage: Storage }, env: Env) {
    this.#storage = state.storage
    this.#env = env
  }

  /** Forget the copy, and the code kept for any Google account connected to it. */
  async #clear() {
    for (const account of (await this.#storage.get<string[]>('owners')) ?? []) {
      await stub(this.#env.ACCOUNTS, account).fetch(new Request('https://account/', { method: 'DELETE' }))
    }
    await this.#storage.deleteAlarm()
    await this.#storage.deleteAll()
  }

  async fetch(req: Request): Promise<Response> {
    const q = new URL(req.url).searchParams
    if (req.method === 'DELETE') {
      await this.#clear()
      return empty(204)
    }
    // from this service only (`google` below): the routes above never pass a PUT on
    if (req.method === 'PUT') {
      const account = await req.text()
      const owners = (await this.#storage.get<string[]>('owners')) ?? []
      if (!owners.includes(account)) {
        if (owners.length >= MAX_OWNERS) return empty(409)
        await this.#storage.put('owners', [...owners, account])
        await this.#storage.setAlarm(Date.now() + KEEP_MS)
      }
      return empty(204)
    }
    if (req.method === 'GET') {
      const saved = await this.#storage.get<Saved>('saved')
      if (!saved) return json(404, { error: 'not found' })
      return revParam(q.get('have')) === saved.rev ? empty(204) : json(200, saved)
    }
    // read the body before looking at what is stored, so nothing can change between the check and the write
    const data = await req.text()
    const base = revParam(q.get('rev'))
    const saved = await this.#storage.get<Saved>('saved')
    if (!saved && base !== 0) return json(404, { error: 'not found' })
    if (saved && saved.rev !== base) return json(409, saved)
    const rev = (saved?.rev ?? 0) + 1
    await this.#storage.put('saved', { rev, data } satisfies Saved)
    await this.#storage.setAlarm(Date.now() + KEEP_MS)
    return json(200, { rev })
  }

  async alarm() {
    await this.#clear()
  }
}

interface Kept {
  code: string
  id: string
}

/** The sync code kept for one Google account. The first device to sign in sets it; later ones are given it. */
export class Account {
  #storage: Storage
  constructor(state: { storage: Storage }) {
    this.#storage = state.storage
  }

  async fetch(req: Request): Promise<Response> {
    if (req.method === 'DELETE') {
      await this.#storage.deleteAll()
      return empty(204)
    }
    const offered = (await req.json()) as Kept
    const kept = await this.#storage.get<Kept>('kept')
    if (!kept) await this.#storage.put('kept', offered)
    return json(200, kept ?? offered)
  }
}

/**
 * Body: {token, secret, code, id}. The device offers a code (its own if it already syncs, else a new one) with the id
 * made from it, and must use the one that comes back.
 */
async function google(req: Request, env: Env): Promise<Response> {
  const body = await readLimited(req)
  let d: Record<string, unknown>
  try {
    d = JSON.parse(body ?? '')
  } catch {
    return json(400, { error: 'bad body' })
  }
  const { token, secret, code, id } = d ?? {}
  if (typeof token !== 'string' || typeof secret !== 'string' || typeof code !== 'string' || typeof id !== 'string') return json(400, { error: 'bad body' })
  if (!/^[0-9A-HJKMNP-TV-Z]{20}$/.test(code) || !/^[0-9a-f]{64}$/.test(id)) return json(400, { error: 'bad body' })
  let sub: string | undefined
  try {
    sub = await verifyGoogle(token, secret, env.GOOGLE_CLIENT_ID, env.GOOGLE_CERTS_URL)
  } catch {
    return json(503, { error: 'could not check with Google' })
  }
  if (!sub) return json(401, { error: 'sign-in not accepted' })
  const account = await sha256(`knotical-google:${sub}`)
  const kept = (await (await stub(env.ACCOUNTS, account).fetch(new Request('https://account/', { method: 'POST', body: JSON.stringify({ code, id }) }))).json()) as Kept
  // so that deleting the copy, or its expiry, also forgets the account
  const put = await stub(env.BOXES, kept.id).fetch(new Request('https://box/', { method: 'PUT', body: account }))
  if (put.status === 409) {
    await stub(env.ACCOUNTS, account).fetch(new Request('https://account/', { method: 'DELETE' }))
    return json(409, { error: 'too many accounts for this code' })
  }
  return json(200, { code: kept.code })
}

async function handle(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url)
  if (url.pathname === '/v1/google') return req.method === 'POST' ? google(req, env) : json(405, { error: 'method not allowed' })
  const id = /^\/v1\/([0-9a-f]{64})$/.exec(url.pathname)?.[1]
  if (!id) return json(404, { error: 'no such route' })
  const box = stub(env.BOXES, id)
  if (req.method === 'GET' || req.method === 'DELETE') return box.fetch(new Request(req.url, { method: req.method }))
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' })
  if (revParam(url.searchParams.get('rev')) === undefined) return json(400, { error: 'rev is required' })
  const body = await readLimited(req)
  if (body === undefined) return json(413, { error: 'too large' })
  if (!/^[A-Za-z0-9_-]+$/.test(body)) return json(400, { error: 'bad body' })
  return box.fetch(new Request(req.url, { method: 'POST', body }))
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = req.headers.get('origin')
    if (origin === null || !env.ALLOWED_ORIGINS.split(',').includes(origin)) return json(403, { error: 'origin not allowed' })
    const res = req.method === 'OPTIONS' ? empty(204) : await handle(req, env)
    const out = new Response(res.body, res)
    out.headers.set('access-control-allow-origin', origin)
    out.headers.set('vary', 'origin')
    out.headers.set('cache-control', 'no-store')
    if (req.method === 'OPTIONS') {
      out.headers.set('access-control-allow-methods', 'GET, POST, DELETE')
      out.headers.set('access-control-max-age', '7200')
    }
    return out
  },
}
