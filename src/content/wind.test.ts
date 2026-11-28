import { describe, expect, it } from 'vitest'
import { SAIL_ALIASES, SAIL_TERMS } from './terms'
import { LEE_SHORE } from './seamanship'
import { seamanship } from './sectionsD'
import { sailing } from './sectionsA'
import { glossary, resolve } from '../quiz/helpers'
import { gradeText } from '../quiz/grade'
import type { Question } from '../quiz/types'

/** Typed glossary answer list for a term, as the sailing bank builds it. */
function acceptFor(term: string) {
  const items = glossary(SAIL_TERMS, { noun: 'term', aliases: SAIL_ALIASES })
  const def = SAIL_TERMS.find(t => t[0] === term)![1]
  for (let i = 0; i < 400; i++) {
    for (const item of items) {
      const q = resolve(item)
      if (q.kind === 'fill' && q.prompt.endsWith(def)) return q.accept ?? []
    }
  }
  throw new Error(`no fill for ${term}`)
}

const allQuestions = (bank: { items: unknown[] }, draws = 30): Question[] => bank.items.flatMap(item => (typeof item === 'function' ? Array.from({ length: draws }, () => (item as () => Question)()) : [item as Question]))

// Section I Part D, slides 7, 10, 13–16
describe('wind terms (Section I Part D)', () => {
  it('accepts the deck’s synonyms in typed glossary answers', () => {
    expect(gradeText(acceptFor('Bearing away'), 'bearing off')).toBe(true)
    expect(gradeText(acceptFor('Bearing away'), 'bear away')).toBe(true)
    expect(gradeText(acceptFor('Heading up'), 'head up')).toBe(true)
    expect(gradeText(acceptFor('Leeward'), 'lee')).toBe(true)
    expect(gradeText(acceptFor('Windward'), 'to weather')).toBe(true)
    expect(gradeText(acceptFor('Lee of shore'), 'in the lee of the shore')).toBe(true)
    expect(gradeText(acceptFor('Course over ground'), 'COG')).toBe(true)
  })

  it('teaches windward/leeward synonyms and the lee of shore', () => {
    const def = (t: string) => SAIL_TERMS.find(e => e[0] === t)![1]
    expect(def('Windward')).toMatch(/upwind.*to weather/)
    expect(def('Leeward')).toMatch(/downwind.*lee/)
    expect(def('Leeway')).toMatch(/sails and hull/)
    expect(def('Lee of shore')).toMatch(/weather shore/)
  })

  it('a lee shore need not be land', () => {
    expect(LEE_SHORE.what).toMatch(/boat/)
    expect(LEE_SHORE.what).toMatch(/dock/)
    expect(LEE_SHORE.what).toMatch(/buoy/)
  })

  it('never accepts bare “lee” for a lee shore (in the lee means sheltered)', () => {
    const leeShoreFills = allQuestions(seamanship.bank).filter(q => q.kind === 'fill' && (q.accept ?? []).some(a => /lee shore/i.test(a)))
    expect(leeShoreFills.length).toBeGreaterThan(0)
    for (const q of leeShoreFills) if (q.kind === 'fill') expect(gradeText(q.accept ?? [], 'lee'), q.prompt).toBe(false)
  })

  it('the sailing section has a Part D wind lesson', () => {
    expect(sailing.lessons.some(l => l.id === 'wind')).toBe(true)
  })
})
