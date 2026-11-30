import { describe, expect, it } from 'vitest'
import { LOOPS, allSameSense, coilLoops } from './coil'

describe('coil geometry', () => {
  it('a perfect coil turns one way with equal loops; a figure eight alternates', () => {
    expect(coilLoops('perfect')).toHaveLength(LOOPS)
    expect(allSameSense(coilLoops('perfect'))).toBe(true)
    expect(allSameSense(coilLoops('eight'))).toBe(false)
  })

  it('every figure-eight lobe starts and ends at the crossing, so the loops join into an eight', () => {
    for (const l of coilLoops('eight')) {
      expect(l.d.startsWith('M 110 100 ')).toBe(true)
      expect(l.d.endsWith(', 110 100')).toBe(true)
    }
  })
})
