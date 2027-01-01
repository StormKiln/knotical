/**
 * Google sends the student back to the app's own address with its answer after the `#`, where the app's routes live.
 * main.tsx calls `catchGoogleReply` before the router reads the address, so the answer never looks like a page, and
 * the token doesn't stay in the address bar or the history.
 */
let reply: URLSearchParams | undefined

export function catchGoogleReply() {
  const hash = location.hash.slice(1)
  if (hash.startsWith('/')) return
  const q = new URLSearchParams(hash)
  if (!q.has('state') || !(q.has('id_token') || q.has('error'))) return
  reply = q
  history.replaceState(null, '', `${location.pathname}#/sync`)
}

/**
 * The answer, if one is waiting. Reading it leaves it in place: React can throw away a page's first render and start
 * again (a background sync is enough to cause it), and the second render has to find it too.
 */
export const googleReply = (): URLSearchParams | undefined => reply

/** Call once the page is really on screen and dealing with the answer. */
export function clearGoogleReply() {
  reply = undefined
}
