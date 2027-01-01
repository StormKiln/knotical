/** Checks a Google sign-in. Nothing from the token is kept except the account number, and that only as a hash. */
import { MAX_SIGNIN_AGE_S } from './limits'

const CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs'
const CERTS_KEEP_MS = 3_600_000

type Jwk = JsonWebKey & { kid?: string }
let certs: { at: number; url: string; keys: Jwk[] } | undefined

async function certFor(kid: string, url: string): Promise<Jwk | undefined> {
  const fresh = certs && certs.url === url && Date.now() - certs.at < CERTS_KEEP_MS
  const known = fresh ? certs?.keys.find(k => k.kid === kid) : undefined
  if (known) return known
  // Google rotates its keys, so an unknown one means looking again; but not over and over for made-up ones
  if (fresh && Date.now() - certs!.at < 60_000) return undefined
  const res = await fetch(url)
  if (!res.ok) throw new Error(`certs: ${res.status}`)
  certs = { at: Date.now(), url, keys: ((await res.json()) as { keys: Jwk[] }).keys }
  return certs.keys.find(k => k.kid === kid)
}

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const part = (s: string): Record<string, unknown> => JSON.parse(new TextDecoder().decode(bytes(s)))

export async function sha256(text: string): Promise<string> {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return Array.from(h, b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * The account number in a valid, recent token made for this app, or undefined. `secret` is what the device kept while
 * the student was at Google: the token carries only its hash, so a token on its own is no use to anyone else.
 * Throws if Google's keys can't be fetched.
 */
export async function verifyGoogle(token: string, secret: string, clientId: string, certsUrl = CERTS_URL): Promise<string | undefined> {
  const [h, p, s, extra] = token.split('.')
  if (!h || !p || !s || extra !== undefined || !clientId) return undefined
  let head, claims, sig
  try {
    head = part(h)
    claims = part(p)
    sig = bytes(s)
  } catch {
    return undefined
  }
  if (head.alg !== 'RS256' || typeof head.kid !== 'string') return undefined
  const jwk = await certFor(head.kid, certsUrl)
  if (!jwk) return undefined
  const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
  if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, new TextEncoder().encode(`${h}.${p}`)))) return undefined
  const now = Date.now() / 1000
  const { iss, aud, exp, iat, nonce, sub } = claims
  if (iss !== 'https://accounts.google.com' && iss !== 'accounts.google.com') return undefined
  if (aud !== clientId || typeof exp !== 'number' || exp < now || typeof iat !== 'number' || iat < now - MAX_SIGNIN_AGE_S) return undefined
  if (nonce !== (await sha256(secret))) return undefined
  return typeof sub === 'string' && sub ? sub : undefined
}
