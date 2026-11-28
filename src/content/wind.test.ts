import { describe, expect, it } from 'vitest'
import { SAIL_ALIASES, SAIL_TERMS } from './terms'
import { LEE_SHORE } from './seamanship'
import { seamanship } from './sectionsD'
import { sailing } from './sectionsA'
import { glossary, resolve } from '../quiz/helpers'
import { gradeList, gradeNumeric, gradeText } from '../quiz/grade'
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

const findQ = (bank: { items: unknown[] }, re: RegExp) => {
  const q = allQuestions(bank, 40).find(x => re.test(x.prompt))
  expect(q, String(re)).toBeTruthy()
  return q!
}
/** The bank item (usually a generator) whose questions match `re`; call it to draw a fresh question. */
const findItem = (bank: { items: unknown[] }, re: RegExp) => {
  const item = bank.items.find(it => re.test((typeof it === 'function' ? (it as () => Question)() : (it as Question)).prompt))
  expect(item, String(re)).toBeTruthy()
  return () => (typeof item === 'function' ? (item as () => Question)() : (item as Question))
}
const typed = (q: Question, answer: string) => {
  if (q.kind === 'fill') return q.numeric ? gradeNumeric(q.numeric, answer) : gradeText(q.accept ?? [], answer)
  throw new Error(`${q.prompt} is not typed`)
}

describe('deck quiz questions are answerable in the app, typed', () => {
  it('Part D: heading up, lee shore danger, wind named from, leeway', () => {
    expect(typed(findQ(sailing.bank, /^Define “heading up”/), 'heading up')).toBe(true)
    expect(typed(findQ(seamanship.bank, /main danger of a lee shore/), 'shipwreck')).toBe(true)
    expect(typed(findQ(seamanship.bank, /main danger of a lee shore/), 'being blown ashore')).toBe(true)
    expect(typed(findQ(sailing.bank, /direction the wind blows _____/), 'from')).toBe(true)
    expect(typed(findQ(sailing.bank, /blowing from the north is called/), 'north')).toBe(true)
    expect(typed(findQ(sailing.bank, /^Name the condition: the wind pushes sideways/), 'leeway')).toBe(true)
  })

  it('Part E: close-hauled angle, in irons, the five points of sail', () => {
    const ch = findQ(sailing.bank, /degrees off the wind .* close-hauled/)
    for (const a of ['40', '45', '50']) expect(typed(ch, a)).toBe(true)
    expect(typed(ch, '30')).toBe(false)
    expect(typed(findQ(sailing.bank, /no-sail zone \(in irons\)/), '90')).toBe(true)
    expect(typed(findQ(sailing.bank, /head to wind in the no-sail zone/), 'in irons')).toBe(true)
    const five = findQ(sailing.bank, /^Name the five points of sail/)
    expect(five.kind).toBe('list')
    if (five.kind === 'list') expect(gradeList(five, ['run', 'broad reach', 'close hauled', 'beam reach', 'close reach']).credit).toBe(1)
  })

  it('names the wind in the picture for where it blows from', () => {
    const draw = findItem(sailing.bank, /What do sailors call this wind/)
    for (let i = 0; i < 40; i++) {
      const q = draw()
      if (q.visual?.type !== 'windfrom' || q.kind !== 'fill') throw new Error('bad picture')
      const n = q.visual.from
      const word = { 0: 'northerly', 45: 'north-easterly', 90: 'east wind', 135: 'SE', 180: 'south', 225: 'southwesterly', 270: 'westerly', 315: 'north west' }[n]!
      expect(gradeText(q.accept ?? [], word), `${n} ${word}`).toBe(true)
      expect(gradeText(q.accept ?? [], n === 0 ? 'south' : 'north'), `${n} wrong way`).toBe(false)
    }
  })

  it('the turn picture matches its answer', () => {
    const draw = findItem(sailing.bank, /heading up or bearing away\?$/)
    for (let i = 0; i < 40; i++) {
      const q = draw()
      if (q.visual?.type !== 'turn') throw new Error('bad picture')
      expect(typed(q, q.visual.up ? 'head up' : 'bearing off')).toBe(true)
      expect(typed(q, q.visual.up ? 'bearing away' : 'heading up')).toBe(false)
    }
  })
})
