import { describe, expect, it, vi } from 'vitest'
import { ariaDisabled } from './ariaDisabled'

describe('ariaDisabled', () => {
  it('runs the handler when on, and is a marked no-op when off', () => {
    const fn = vi.fn()
    const on = ariaDisabled(false, fn)
    expect(on['aria-disabled']).toBeUndefined()
    on.onClick()
    expect(fn).toHaveBeenCalledTimes(1)
    const off = ariaDisabled(true, fn)
    expect(off['aria-disabled']).toBe(true)
    off.onClick()
    expect(fn).toHaveBeenCalledTimes(1)
  })
})
