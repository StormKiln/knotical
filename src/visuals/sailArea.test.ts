import { describe, expect, it } from 'vitest'
import { furledArea, furlWords, headsailFor, reefArea, reefHeel, JIFFY_STEPS, windWord } from './sailArea'

describe('furling', () => {
  it('area falls as the sail rolls in, and stays in range', () => {
    expect(furledArea(0)).toBe(1)
    expect(furledArea(1)).toBe(0)
    expect(furledArea(0.4)).toBeCloseTo(0.6)
    expect(furledArea(-1)).toBe(1)
    expect(furledArea(2)).toBe(0)
  })
  it('describes the three states', () => {
    expect(furlWords(0)).toMatch(/Fully unfurled/)
    expect(furlWords(1)).toMatch(/Fully furled/)
    expect(furlWords(0.5)).toMatch(/about 50%/)
  })
})

describe('jiffy reef steps', () => {
  it('ends with the reef in, the points tied, and both cringles down', () => {
    const last = JIFFY_STEPS[JIFFY_STEPS.length - 1]
    expect([last.luff, last.leech, last.tied]).toEqual([1, 1, true])
    expect(JIFFY_STEPS[0]).toMatchObject({ luff: 0, leech: 0, tied: false })
  })
  it('the luff goes down before the leech, and the points are tied last', () => {
    const luffDone = JIFFY_STEPS.findIndex(s => s.luff === 1)
    const leechDone = JIFFY_STEPS.findIndex(s => s.leech === 1)
    const tied = JIFFY_STEPS.findIndex(s => s.tied)
    expect(luffDone).toBeLessThan(leechDone)
    expect(leechDone).toBeLessThan(tied)
  })
  it('reducing area reduces heel (the deck’s definition of reefing)', () => {
    const first = JIFFY_STEPS[0]
    const last = JIFFY_STEPS[JIFFY_STEPS.length - 1]
    expect(reefArea(last)).toBeLessThan(reefArea(first))
    expect(reefHeel(22, last)).toBeLessThan(reefHeel(22, first))
  })
})

describe('headsail for the wind', () => {
  it('steps down from the #1 genoa to the storm jib as the wind rises', () => {
    expect([4, 15, 25, 40].map(k => headsailFor(k).n)).toEqual([1, 2, 3, 4])
  })
  it('never gets bigger as the wind rises', () => {
    let last = 0
    for (let k = 0; k <= 50; k++) {
      const n = headsailFor(k).n
      expect(n).toBeGreaterThanOrEqual(last)
      last = n
    }
  })
  it('uses the weather section’s bands', () => {
    expect([11, 12, 19, 20, 33, 34].map(windWord)).toEqual(['Light', 'Moderate', 'Moderate', 'Strong', 'Strong', 'Gale'])
  })
})
