import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { buildExam } from './helpers'
import { seedRandom } from '../test/seed'

/** Mock exam integration for the Section I material (#104). */
const banks = SECTIONS.map(s => s.bank)
const EXAMS = 300

let restore: () => void
beforeEach(() => {
  restore = seedRandom(104).mockRestore
})
afterEach(() => restore())

describe('mock exam (#104)', () => {
  it('never asks tap-the-part questions; the written exam has none', () => {
    for (let i = 0; i < 40; i++) expect(buildExam(banks, 60).filter(q => q.kind === 'hotspot')).toEqual([])
  })

  it('gives every label diagram a fair turn', () => {
    const seen = new Map<string, number>()
    for (let i = 0; i < EXAMS; i++) {
      const label = buildExam(banks, 40).find(q => q.kind === 'label')
      expect(label, 'a 40-question exam holds one label question').toBeTruthy()
      if (label?.kind === 'label') seen.set(label.diagram, (seen.get(label.diagram) ?? 0) + 1)
    }
    // the Section I diagrams are all in the pool
    for (const d of ['boat', 'deck', 'rig', 'rigfront', 'directions', 'wind', 'points', 'dock', 'symbols', 'sail']) {
      // uniform over ~10 diagrams ≈ 30 of 300; anything above 10 rules out starvation
      expect(seen.get(d) ?? 0, d).toBeGreaterThan(10)
    }
  })

  it('draws the Part A deck quiz items like any other question', () => {
    let exams = 0
    for (let i = 0; i < EXAMS; i++) if (buildExam(banks, 50).some(q => q.key?.startsWith('deckA:'))) exams++
    // Documented rate: about 7% of 50-question exams (21 of 300 with this seed). The parts bank holds ~200
    // exam-eligible items and an exam draws ~2–3 from it, so five deck items land at their fair share.
    expect(exams).toBeGreaterThan(EXAMS * 0.03)
  })
})
