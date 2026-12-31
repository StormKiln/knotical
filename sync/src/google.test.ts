import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import worker from './index'
import { CERTS_URL, ID, fakeEnv, fakeGoogle } from './fake'

const ORIGIN = 'https://app.test'
const CODE = '0123456789ABCDEFGHJK'
const OTHER = 'ZZZZZZZZZZZZZZZZZZZZ'
let google: Awaited<ReturnType<typeof fakeGoogle>>

beforeAll(async () => {
  google = await fakeGoogle()
  vi.stubGlobal('fetch', async (url: string) => (url === CERTS_URL ? new Response(JSON.stringify(google.certs)) : new Response(null, { status: 404 })))
})
afterAll(() => vi.unstubAllGlobals())

const setup = () => {
  const f = fakeEnv(ORIGIN)
  const call = (method: string, path: string, body?: string) => worker.fetch(new Request(`https://sync.test${path}`, { method, body, headers: { origin: ORIGIN } }), f.env)
  const signIn = (token: string, over: Record<string, unknown> = {}) => call('POST', '/v1/google', JSON.stringify({ token, secret: 's', code: CODE, id: ID, ...over }))
  return { ...f, call, signIn }
}

describe('Google accounts', () => {
  it('keeps the first code offered and gives it to later devices', async () => {
    const { signIn } = setup()
    const t = await google.forSecret('42', 's')
    expect(await (await signIn(t)).json()).toEqual({ code: CODE })
    expect(await (await signIn(t, { code: OTHER, id: 'b'.repeat(64) })).json()).toEqual({ code: CODE })
    expect(await (await signIn(await google.forSecret('43', 's'), { code: OTHER, id: 'b'.repeat(64) })).json()).toEqual({ code: OTHER })
  })
  it('never stores the account number itself', async () => {
    const { signIn, accounts, stores } = setup()
    await signIn(await google.forSecret('4242424242', 's'))
    expect(JSON.stringify([[...accounts].map(([k, v]) => [k, ...v]), [...stores].map(([k, v]) => [k, ...v])])).not.toContain('4242424242')
  })
  it('refuses anything but a valid, recent token made for this app and this device', async () => {
    const { signIn, accounts } = setup()
    const now = Math.floor(Date.now() / 1000)
    const other = await fakeGoogle()
    const good = await google.forSecret('42', 's')
    const [h, , s] = good.split('.')
    const bad = [
      await google.forSecret('42', 's', { aud: 'someone-else' }),
      await google.forSecret('42', 's', { iss: 'https://evil.test' }),
      await google.forSecret('42', 's', { exp: now - 1 }),
      await google.forSecret('42', 's', { iat: now - 3600 }),
      await google.forSecret('42', 'another device'),
      await google.forSecret('42', 's', {}, { alg: 'none' }),
      await other.forSecret('42', 's'),
      `${h}.${(await google.forSecret('43', 's')).split('.')[1]}.${s}`,
      'x.y.z',
      '',
    ]
    for (const t of bad) expect((await signIn(t)).status).toBe(401)
    expect(accounts.size).toBe(0)
  })
  it('refuses malformed requests', async () => {
    const { signIn, call } = setup()
    const t = await google.forSecret('42', 's')
    expect((await signIn(t, { code: 'short' })).status).toBe(400)
    expect((await signIn(t, { id: '../x' })).status).toBe(400)
    expect((await call('POST', '/v1/google', 'nonsense')).status).toBe(400)
    expect((await call('POST', '/v1/google', 'null')).status).toBe(400)
    expect((await call('GET', '/v1/google')).status).toBe(405)
  })
  it('deleting the copy forgets the account too', async () => {
    const { signIn, call, accounts, stores } = setup()
    await signIn(await google.forSecret('42', 's'))
    await call('POST', `/v1/${ID}?rev=0`, 'AAA')
    expect((await call('GET', `/v1/${ID}`)).status).toBe(200)
    await call('DELETE', `/v1/${ID}`)
    expect([...accounts.values(), ...stores.values()].every(s => s.size === 0)).toBe(true)
  })
  it('connecting an account does not count as a stored copy', async () => {
    const { signIn, call } = setup()
    await signIn(await google.forSecret('42', 's'))
    expect((await call('GET', `/v1/${ID}`)).status).toBe(404)
    expect((await call('POST', `/v1/${ID}?rev=0`, 'AAA')).status).toBe(200)
  })
  it('limits how many accounts one code can have', async () => {
    const { signIn } = setup()
    const got = []
    for (let i = 0; i < 6; i++) got.push((await signIn(await google.forSecret(`u${i}`, 's'))).status)
    expect(got).toEqual([200, 200, 200, 200, 200, 409])
  })
})
