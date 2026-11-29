import { describe, expect, it } from 'vitest'
import { cutSamples, sampleStrand } from './knotRope'

describe('cutSamples', () => {
  const all = sampleStrand([
    [0, 0, 0],
    [100, 0, 0],
    [100, 100, 1],
  ])

  it('returns the whole strand when the cut is past the end', () => {
    expect(cutSamples(all, 99)).toBe(all)
  })

  it('ends exactly at the cut', () => {
    const out = cutSamples(all, 0.5)
    expect(out[out.length - 1].t).toBe(0.5)
  })

  it('does not throw when an eased animation asks for a cut before the first sample', () => {
    for (const cut of [-0.2, -1e-6, 0]) {
      const out = cutSamples(all, cut)
      expect(out.length).toBeGreaterThan(0)
      expect(out.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true)
    }
  })
})
