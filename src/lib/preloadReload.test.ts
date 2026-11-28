import { describe, expect, it, vi } from 'vitest'
import { reloadOnce } from './preloadReload'

const store = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('reloadOnce', () => {
  it('reloads the first time, then refuses within the window so a missing chunk cannot loop', () => {
    const reload = vi.fn()
    const s = store()
    expect(reloadOnce(reload, s, 1000)).toBe(true)
    expect(reloadOnce(reload, s, 5000)).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('reloads again for a later deploy', () => {
    const reload = vi.fn()
    const s = store()
    reloadOnce(reload, s, 1000)
    expect(reloadOnce(reload, s, 1000 + 120_000)).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
  })

  it('with storage blocked (null), falls back to a URL marker: one reload, then none', () => {
    const reload = vi.fn()
    expect(reloadOnce(reload, null, 1000, '')).toBe(true)
    expect(reload).toHaveBeenCalledWith(1000)
    // the reloaded page carries ?_r=1000 and the chunk is still missing
    expect(reloadOnce(reload, null, 5000, '?_r=1000')).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
    // a later deploy, after the window, may reload again
    expect(reloadOnce(reload, null, 1000 + 120_000, '?_r=1000')).toBe(true)
  })

  it('falls back to the URL marker when storage throws', () => {
    const reload = vi.fn()
    const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => {} }
    expect(reloadOnce(reload, broken, 1000, '')).toBe(true)
    expect(reloadOnce(reload, broken, 2000, '?_r=1000')).toBe(false)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('falls back when writes silently do not persist', () => {
    const reload = vi.fn()
    const amnesiac = { getItem: () => null, setItem: () => {} }
    expect(reloadOnce(reload, amnesiac, 1000, '')).toBe(true)
    expect(reloadOnce(reload, amnesiac, 2000, '?_r=1000')).toBe(false)
  })
})
