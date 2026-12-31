import { describe, expect, it } from 'vitest'
import worker, * as entry from './index'
import { ID, fakeEnv } from './fake'
import { KEEP_MS, MAX_BODY } from './limits'

const ORIGIN = 'https://app.test'
const setup = () => {
  const { env, stores } = fakeEnv(ORIGIN)
  const call = (method: string, path: string, body?: string, origin: string | null = ORIGIN) =>
    worker.fetch(new Request(`https://sync.test${path}`, { method, body, headers: origin ? { origin } : {} }), env)
  return { call, stores }
}
const at = `/v1/${ID}`

describe('sync service', () => {
  it('exports only what the Workers runtime accepts from an entry file', () => {
    expect(Object.keys(entry).sort()).toEqual(['Account', 'Box', 'default'])
  })
  it('stores, returns and revises a copy', async () => {
    const { call } = setup()
    expect((await call('GET', at)).status).toBe(404)
    expect(await (await call('POST', `${at}?rev=0`, 'AAA')).json()).toEqual({ rev: 1 })
    expect(await (await call('GET', at)).json()).toEqual({ rev: 1, data: 'AAA' })
    expect((await call('GET', `${at}?have=1`)).status).toBe(204)
    expect(await (await call('POST', `${at}?rev=1`, 'BBB')).json()).toEqual({ rev: 2 })
  })
  it('refuses a write against an old revision and hands back the current copy', async () => {
    const { call } = setup()
    await call('POST', `${at}?rev=0`, 'AAA')
    await call('POST', `${at}?rev=1`, 'BBB')
    for (const rev of [0, 1, 3]) {
      const r = await call('POST', `${at}?rev=${rev}`, 'CCC')
      expect([r.status, await r.json()]).toEqual([409, { rev: 2, data: 'BBB' }])
    }
  })
  it('of two simultaneous writes, one wins', async () => {
    const { call } = setup()
    const rs = await Promise.all([call('POST', `${at}?rev=0`, 'AAA'), call('POST', `${at}?rev=0`, 'BBB')])
    expect(rs.map(r => r.status).sort()).toEqual([200, 409])
  })
  it('a deleted copy is not brought back by a device that still has it', async () => {
    const { call } = setup()
    await call('POST', `${at}?rev=0`, 'AAA')
    expect((await call('DELETE', at)).status).toBe(204)
    expect((await call('POST', `${at}?rev=1`, 'BBB')).status).toBe(404)
  })
  it('rejects bad ids, bodies, methods and origins', async () => {
    const { call, stores } = setup()
    expect((await call('GET', '/v1/abc')).status).toBe(404)
    expect((await call('PUT', at, 'AAA')).status).toBe(405)
    expect((await call('POST', at, 'AAA')).status).toBe(400)
    expect((await call('POST', `${at}?rev=0`, '<script>')).status).toBe(400)
    expect((await call('POST', `${at}?rev=0`, 'A'.repeat(MAX_BODY + 1))).status).toBe(413)
    expect((await call('POST', `${at}?rev=0`, 'AAA', 'https://evil.test')).status).toBe(403)
    expect((await call('GET', at, undefined, null)).status).toBe(403)
    expect([...stores.values()].every(s => s.size === 0)).toBe(true)
  })
  it('answers the preflight a delete needs', async () => {
    const r = await setup().call('OPTIONS', at)
    expect(r.status).toBe(204)
    expect(r.headers.get('access-control-allow-origin')).toBe(ORIGIN)
    expect(r.headers.get('access-control-allow-methods')).toContain('DELETE')
  })
  it('deletes itself when nobody has written for a long time', async () => {
    const mem = new Map<string, unknown>()
    let alarm = 0
    const box = new entry.Box({
      storage: {
        get: async <T,>(k: string) => mem.get(k) as T | undefined,
        put: async (k, v) => void mem.set(k, v),
        deleteAll: async () => mem.clear(),
        setAlarm: async t => void (alarm = t),
        deleteAlarm: async () => {},
      },
    }, fakeEnv(ORIGIN).env)
    await box.fetch(new Request('https://x/?rev=0', { method: 'POST', body: 'AAA' }))
    expect(alarm).toBeGreaterThan(Date.now() + KEEP_MS - 60_000)
    await box.alarm()
    expect(mem.size).toBe(0)
  })
})
