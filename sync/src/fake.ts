/** An in-memory stand-in for the Durable Object platform and for Google, for tests (here and in the app's sync tests). */
import { Account, Box, type Env } from './index'
import { sha256 } from './google'

export const ID = 'a'.repeat(64)
export const CLIENT_ID = 'test.apps.googleusercontent.com'
export const CERTS_URL = 'https://google.test/certs'

export function fakeEnv(origin: string) {
  const namespace = (make: (state: ConstructorParameters<typeof Account>[0]) => { fetch(req: Request): Promise<Response> }) => {
    const stores = new Map<string, Map<string, unknown>>()
    const objects = new Map<string, { fetch(req: Request): Promise<Response> }>()
    const queue = new Map<string, Promise<unknown>>()
    const create = (name: string) => {
      const mem = new Map<string, unknown>()
      stores.set(name, mem)
      return make({
        storage: {
          get: async <T,>(k: string) => mem.get(k) as T | undefined,
          put: async (k, v) => void mem.set(k, v),
          deleteAll: async () => mem.clear(),
          setAlarm: async () => {},
          deleteAlarm: async () => {},
        },
      })
    }
    return {
      stores,
      ns: {
        idFromName: (name: string) => name as unknown,
        get: (id: unknown) => ({
          // the real platform holds new events back while storage is in use (input gates); one at a time is the same here
          fetch: (req: Request) => {
            const name = id as string
            if (!objects.has(name)) objects.set(name, create(name))
            const next = (queue.get(name) ?? Promise.resolve()).then(() => objects.get(name)!.fetch(req))
            queue.set(name, next.catch(() => {}))
            return next
          },
        }),
      },
    }
  }
  const boxes = namespace(state => new Box(state, env))
  const accounts = namespace(state => new Account(state))
  const env: Env = { ALLOWED_ORIGINS: origin, GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_CERTS_URL: CERTS_URL, BOXES: boxes.ns, ACCOUNTS: accounts.ns }
  return { env, stores: boxes.stores, accounts: accounts.stores }
}

const b64 = (b: Uint8Array | string) => btoa(typeof b === 'string' ? b : String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** Signs tokens the way Google does, with a key of its own; `certs` is what Google would publish. */
export async function fakeGoogle() {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify'])
  const kid = crypto.randomUUID()
  const certs = { keys: [{ ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid }] }
  const token = async (sub: string, nonce: string, over: Record<string, unknown> = {}, head: Record<string, unknown> = {}) => {
    const now = Math.floor(Date.now() / 1000)
    const text = `${b64(JSON.stringify({ alg: 'RS256', kid, ...head }))}.${b64(JSON.stringify({ iss: 'https://accounts.google.com', aud: CLIENT_ID, sub, nonce, iat: now, exp: now + 3600, ...over }))}`
    return `${text}.${b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(text))))}`
  }
  return { certs, token, forSecret: async (sub: string, secret: string, over?: Record<string, unknown>, head?: Record<string, unknown>) => token(sub, await sha256(secret), over, head) }
}
