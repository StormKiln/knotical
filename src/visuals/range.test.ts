import { describe, expect, it } from 'vitest'
import { RANGE, rangeCaption, rangeView } from './range'

describe('range geometry (#238)', () => {
  it('on the line the marks are one above the other: no gap, hold your course', () => {
    const v = rangeView(0)
    expect(v.gap).toBeCloseTo(0, 9)
    expect(v.frontBearing).toBeCloseTo(0, 9)
    expect(v.steer).toBe('hold')
    expect(v.rearElev).toBeGreaterThan(v.frontElev)
  })

  it('left of the line: the rear appears left of the front, so steer right (towards the front mark)', () => {
    const v = rangeView(-20)
    expect(v.side).toBe('left')
    expect(v.frontBearing).toBeGreaterThan(0)
    expect(v.rearBearing).toBeLessThan(v.frontBearing)
    expect(v.gap).toBeLessThan(0)
    expect(v.steer).toBe('right')
  })

  it('right of the line: the mirror case', () => {
    const v = rangeView(20)
    expect(v.side).toBe('right')
    expect(v.rearBearing).toBeGreaterThan(v.frontBearing)
    expect(v.gap).toBeGreaterThan(0)
    expect(v.steer).toBe('left')
    expect(v.gap).toBeCloseTo(-rangeView(-20).gap, 9)
  })

  it('the rear always appears displaced towards your own side of the line', () => {
    for (const off of [-80, -30, -5, 5, 30, 80]) {
      const v = rangeView(off)
      expect(Math.sign(v.gap)).toBe(Math.sign(off))
      expect(v.steer).toBe(off < 0 ? 'right' : 'left')
    }
  })

  it('the gap grows with the offset and shrinks with distance from the marks', () => {
    const gaps = [5, 10, 20, 40, 80].map(o => Math.abs(rangeView(o).gap))
    for (let i = 1; i < gaps.length; i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1])
    const near = Math.abs(rangeView(20).gap)
    const far = Math.abs(rangeView(20, { ...RANGE, front: RANGE.front + 1000, rear: RANGE.rear + 1000 }).gap)
    expect(far).toBeLessThan(near)
  })

  it('a tiny offset reads as lined up', () => {
    expect(rangeView(0.5).steer).toBe('hold')
  })

  it('captions the boat’s position and the correction', () => {
    expect(rangeCaption(0)).toBe('On the range: hold your course')
    expect(rangeCaption(-20)).toBe('20 m left of the line: steer right')
    expect(rangeCaption(35)).toBe('35 m right of the line: steer left')
  })

  it('rejects marks in the wrong order', () => {
    expect(() => rangeView(0, { ...RANGE, rear: RANGE.front })).toThrow()
  })
})
