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

/** The answer, once. */
export function takeGoogleReply(): URLSearchParams | undefined {
  const r = reply
  reply = undefined
  return r
}
