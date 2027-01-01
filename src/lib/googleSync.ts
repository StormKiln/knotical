/**
 * Sign in with Google, for device sync. Signing in only finds the student's sync code: the service keeps one code per
 * account, and from there everything is ordinary sync (sync.ts). The page goes to Google and comes back; no Google
 * script is loaded, and only the account number is asked for (scope `openid`), not a name or an email address.
 */
import { connectGoogle, type ConnectResult } from './sync'
import { syncAvailable } from './syncLink'

export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
export const googleAvailable = () => syncAvailable() && GOOGLE_CLIENT_ID !== ''

const KEY = 'knotical:google-signin'
const MAX_AWAY_MS = 15 * 60_000

/** `elsewhere`: the answer arrived in a browser that never asked, e.g. Safari instead of the home-screen app. */
export type GoogleResult = ConnectResult | 'cancelled' | 'elsewhere' | 'storage'

const random = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('')

async function sha256(text: string) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return Array.from(h, b => b.toString(16).padStart(2, '0')).join('')
}

/** Must match an address registered with Google exactly (see README). */
export const returnAddress = () => new URL('./', `${location.origin}${location.pathname}`).href

/** Leave for Google. Returns a result only if that wasn't possible. */
export async function goToGoogle(leave: (url: string) => void = url => location.assign(url)): Promise<GoogleResult | undefined> {
  const pending = { state: random(), secret: random(), at: Date.now() }
  try {
    localStorage.setItem(KEY, JSON.stringify(pending))
  } catch {
    return 'storage'
  }
  const q = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: returnAddress(),
    response_type: 'id_token',
    scope: 'openid',
    prompt: 'select_account',
    state: pending.state,
    // Google puts this in the token; the service checks it against the secret, which never goes to Google
    nonce: await sha256(pending.secret),
  })
  leave(`https://accounts.google.com/o/oauth2/v2/auth?${q}`)
  return undefined
}

function takePending(): { state: string; secret: string } | undefined {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { state?: unknown; secret?: unknown; at?: unknown } | null
    localStorage.removeItem(KEY)
    if (typeof d?.state !== 'string' || typeof d.secret !== 'string' || typeof d.at !== 'number' || Date.now() - d.at > MAX_AWAY_MS) return undefined
    return { state: d.state, secret: d.secret }
  } catch {
    return undefined
  }
}

/** Finish with what Google sent back. */
export async function finishGoogle(reply: URLSearchParams): Promise<GoogleResult> {
  const pending = takePending()
  if (!pending || reply.get('state') !== pending.state) return 'elsewhere'
  const token = reply.get('id_token')
  if (!token) return reply.get('error') === 'access_denied' ? 'cancelled' : 'refused'
  return connectGoogle(token, pending.secret)
}
