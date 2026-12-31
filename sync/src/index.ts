/**
 * Device sync for Knotical: one small encrypted blob per sync id, with a revision number.
 *
 * The app encrypts before it sends and derives the id from the student's code (src/lib/syncCrypto.ts), so this
 * service never sees progress, codes or names, and cannot merge anything: devices do that and write the result back.
 *
 *   GET    /v1/<id>?have=<rev>   200 {rev,data} | 204 already have it | 404 nothing stored
 *   POST   /v1/<id>?rev=<rev>    200 {rev} | 409 {rev,data} someone wrote first | 404 deleted since (rev 0 creates)
 *   DELETE /v1/<id>              204
 *
 * The POST body is text/plain and there are no custom headers, so browsers skip the CORS preflight: one sync is one
 * request against the free plan's daily allowance.
 */
import { KEEP_MS, MAX_BODY } from './limits'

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
export interface Env {
  ALLOWED_ORIGINS: string
  BOXES: { idFromName(name: string): unknown; get(id: unknown): Stub }
}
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
  constructor(state: { storage: Storage }) {
    this.#storage = state.storage
  }

  async fetch(req: Request): Promise<Response> {
    const q = new URL(req.url).searchParams
    if (req.method === 'DELETE') {
      await this.#storage.deleteAlarm()
      await this.#storage.deleteAll()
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
    await this.#storage.deleteAll()
  }
}

async function handle(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url)
  const id = /^\/v1\/([0-9a-f]{64})$/.exec(url.pathname)?.[1]
  if (!id) return json(404, { error: 'no such route' })
  const box = env.BOXES.get(env.BOXES.idFromName(id))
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
