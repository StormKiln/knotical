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

  it('never reloads when storage is unavailable (cannot guard against loops)', () => {
    const reload = vi.fn()
    const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => {} }
    expect(reloadOnce(reload, broken)).toBe(false)
    expect(reload).not.toHaveBeenCalled()
  })
})
