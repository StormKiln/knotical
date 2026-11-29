import { describe, expect, it } from 'vitest'
import { flooredSize, nudge } from './labelFloor'

describe('flooredSize', () => {
  it('leaves labels that already render at the floor alone', () => {
    expect(flooredSize(30, 0.4, 11)).toBeNull()
    expect(flooredSize(11, 1, 11)).toBeNull()
  })
  it('grows a small label just enough to render at the floor', () => {
    // a 13-unit sounding in a 930-wide chart on a 328px column renders at ~4.6px
    const next = flooredSize(13, 328 / 930, 11)!
    expect(next * (328 / 930)).toBeGreaterThanOrEqual(11)
    expect(next * (328 / 930)).toBeLessThan(11.1)
  })
  it('does nothing for an opted-out figure or an unmeasurable one', () => {
    expect(flooredSize(10, 0.3, 0)).toBeNull()
    expect(flooredSize(10, 0, 11)).toBeNull()
    expect(flooredSize(Number.NaN, 0.5, 11)).toBeNull()
  })
})

describe('nudge', () => {
  it('moves a label that sticks out back inside the drawing', () => {
    expect(nudge(-6, 40, 0, 300)).toBe(6)
    expect(nudge(280, 310, 0, 300)).toBe(-10)
    expect(nudge(10, 20, 0, 300)).toBe(0)
  })
  it('leaves a label wider than the drawing where it is', () => {
    expect(nudge(-10, 320, 0, 300)).toBe(0)
  })
})
