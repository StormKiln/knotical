import { afterEach, describe, expect, it, vi } from 'vitest'
import { shuffleMoved } from './random'

afterEach(() => vi.restoreAllMocks())

describe('shuffleMoved', () => {
  it('is never in the original order, even when the shuffle keeps coming out sorted', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999999) // Fisher-Yates then leaves the array unchanged
    const a = ['a', 'b', 'c']
    expect(shuffleMoved(a)).not.toEqual(a)
  })

  it('across many random draws always moves at least one item and keeps all items', () => {
    const a = ['x', 'y', 'z']
    for (let i = 0; i < 2000; i++) {
      const s = shuffleMoved(a)
      expect(s).not.toEqual(a)
      expect([...s].sort()).toEqual(a)
    }
  })

  it('leaves 0 or 1 items alone', () => {
    expect(shuffleMoved([])).toEqual([])
    expect(shuffleMoved(['a'])).toEqual(['a'])
  })
})
