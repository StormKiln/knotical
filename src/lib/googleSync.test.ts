// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { sha256 } from '../../sync/src/google'

const connectGoogle = vi.fn(async () => 'joined' as const)
vi.mock('./sync', () => ({ connectGoogle }))
const { finishGoogle, goToGoogle } = await import('./googleSync')
const { catchGoogleReply, clearGoogleReply, googleReply } = await import('./googleReply')

beforeEach(() => {
  localStorage.clear()
  connectGoogle.mockClear()
})
afterEach(() => vi.useRealTimers())

async function leave() {
  let url = ''
  await goToGoogle(u => (url = u))
  return new URL(url).searchParams
}

it('asks Google for the account number only, and keeps the secret here', async () => {
  const q = await leave()
  expect(q.get('scope')).toBe('openid')
  const { secret, state } = JSON.parse(localStorage.getItem('knotical:google-signin')!)
  expect(q.get('state')).toBe(state)
  expect(q.get('nonce')).toBe(await sha256(secret))
  expect(q.toString()).not.toContain(secret)
})
it('finishes a sign-in once, with the secret', async () => {
  const q = await leave()
  const { secret } = JSON.parse(localStorage.getItem('knotical:google-signin')!)
  const reply = new URLSearchParams({ state: q.get('state')!, id_token: 'T' })
  expect(await finishGoogle(reply)).toBe('joined')
  expect(connectGoogle).toHaveBeenCalledExactlyOnceWith('T', secret)
  expect(await finishGoogle(reply)).toBe('elsewhere')
})
it('ignores a sign-in this browser didn’t start, or started long ago', async () => {
  expect(await finishGoogle(new URLSearchParams({ state: 'x', id_token: 'T' }))).toBe('elsewhere')
  await leave()
  expect(await finishGoogle(new URLSearchParams({ state: 'x', id_token: 'T' }))).toBe('elsewhere')
  const q = await leave()
  vi.useFakeTimers({ now: Date.now() + 3_600_000 })
  expect(await finishGoogle(new URLSearchParams({ state: q.get('state')!, id_token: 'T' }))).toBe('elsewhere')
  expect(connectGoogle).not.toHaveBeenCalled()
})
it('reports a cancelled sign-in', async () => {
  const q = await leave()
  expect(await finishGoogle(new URLSearchParams({ state: q.get('state')!, error: 'access_denied' }))).toBe('cancelled')
})
it('takes Google’s answer out of the address, and leaves ordinary pages alone', () => {
  location.hash = '#/s/parts?lesson=x'
  catchGoogleReply()
  expect(location.hash).toBe('#/s/parts?lesson=x')
  expect(googleReply()).toBeUndefined()
  location.hash = '#state=a&id_token=T'
  catchGoogleReply()
  expect(location.hash).toBe('#/sync')
  expect(googleReply()?.get('id_token')).toBe('T')
  clearGoogleReply()
  expect(googleReply()).toBeUndefined()
})
