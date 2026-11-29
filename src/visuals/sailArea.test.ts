import { describe, expect, it } from 'vitest'
import { furledArea, furlWords, headsailFor, planHeadsail, reefArea, reefHeel, sailSelection, JIFFY_STEPS, windWord } from './sailArea'
import { SAIL_SELECTION, planWords, rowWords } from '../content/sails'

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
  it('steps down from the #1 genoa to the jib at the course table’s 13 knots, and the storm jib beyond it', () => {
    expect([4, 12, 13, 25, 34, 35, 40].map(k => headsailFor(k).n)).toEqual([1, 1, 3, 3, 3, 4, 4])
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

describe('the Section V sail-selection table (#216)', () => {
  it('pins the four rows of slide 24', () => {
    expect(SAIL_SELECTION.map(r => [r.from, r.to, rowWords(r)])).toEqual([
      [0, 12, 'Genoa and full main'],
      [13, 18, 'Jib and full main, or genoa and reefed main'],
      [19, 26, 'Jib and reefed main'],
      [27, 34, 'Jib or reefed main'],
    ])
  })

  it('covers every speed from 0 to 34 knots once, and stops above', () => {
    for (let k = 0; k <= 34; k += 0.5) expect(sailSelection(k), `${k}`).not.toBeNull()
    expect(sailSelection(12.5)!.row.from).toBe(0)
    expect(sailSelection(13)!.row.from).toBe(13)
    expect(sailSelection(34)!.row.from).toBe(27)
    expect(sailSelection(35)).toBeNull()
  })

  it('reads 5, 15, 22 and 30 knots as the table does', () => {
    expect([5, 15, 22, 30].map(k => sailSelection(k)!.row.plans.map(planWords))).toEqual([
      ['genoa and full main'],
      ['jib and full main', 'genoa and reefed main'],
      ['jib and reefed main'],
      ['jib alone', 'reefed main alone'],
    ])
    expect(sailSelection(15)!.sentence).toBe('Course table (Section V slides), 13–18 knots true: jib and full main, or genoa and reefed main.')
  })

  it('names the numbered headsail each plan draws', () => {
    expect(planHeadsail({ headsail: 'genoa', main: 'full' }, 8)).toBe('g1')
    expect(planHeadsail({ headsail: 'genoa', main: 'reefed' }, 15)).toBe('g2')
    expect(planHeadsail({ headsail: 'jib', main: 'reefed' }, 22)).toBe('j3')
    expect(planHeadsail({ headsail: 'none', main: 'reefed' }, 30)).toBeNull()
  })
})
