import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MORE_TERMS, PARTS } from '../content/parts'
import { glossary, pickDistractors, resolve } from './helpers'
import { seedRandom } from '../test/seed'

beforeEach(() => {
  seedRandom(7)
})
afterEach(() => vi.restoreAllMocks())

type Entry = [string, string]
const entries: Entry[] = [...PARTS.map(p => [p.name.replace(' (corner)', ''), p.def] as Entry), ...MORE_TERMS]
const entry = (t: string) => entries.find(e => e[0] === t)!
const others = (t: string) => entries.filter(e => e[0] !== t)

describe('pickDistractors (issue: Genoa offered cabin, winch and stanchions)', () => {
  it('picks sails as wrong answers for a sail', () => {
    const sails = new Set(['Jib', 'Mainsail', 'Storm jib', 'Spinnaker', 'Head', 'Tack', 'Clew', 'Luff', 'Leech', 'Foot', 'Battens', 'Hanks', 'Cringles', 'Reef points', 'Telltales', 'Slides', 'Roller furling', 'Roller reefing', 'Jiffy (slab) reefing', 'Outhaul', 'Cunningham'])
    for (let r = 0; r < 200; r++) {
      const d = pickDistractors(entry('Genoa'), others('Genoa'), 3, 0)
      expect(d).toHaveLength(3)
      for (const t of d) expect(sails.has(t), `${t} is not a sail term`).toBe(true)
    }
  })

  it('never offers deck hardware as a wrong answer for Genoa', () => {
    const banned = ['Cabin', 'Winch', 'Stanchions', 'Cleat', 'Hull', 'Keel', 'Rudder', 'Companionway']
    for (let r = 0; r < 300; r++) for (const t of pickDistractors(entry('Genoa'), others('Genoa'), 3, 0)) expect(banned).not.toContain(t)
  })

  it('uses near-misses: jib for genoa, halyards for sheets', () => {
    const count = (term: string, near: string) => {
      let hits = 0
      for (let r = 0; r < 100; r++) if (pickDistractors(entry(term), others(term), 3, 0).includes(near)) hits++
      return hits
    }
    expect(count('Genoa', 'Jib')).toBeGreaterThan(80)
    expect(count('Sheets', 'Halyards')).toBeGreaterThan(80)
    expect(count('Bow', 'Stern')).toBeGreaterThan(80)
  })

  it('works on definitions too (the “What is meant by” style)', () => {
    const defs = pickDistractors(entry('Genoa'), others('Genoa'), 3, 1)
    expect(defs).toHaveLength(3)
    expect(defs).not.toContain(entry('Genoa')[1])
    expect(defs).toContain(entry('Jib')[1])
  })

  it('still varies between quizzes', () => {
    const seen = new Set<string>()
    for (let r = 0; r < 100; r++) seen.add(pickDistractors(entry('Cleat'), others('Cleat'), 3, 0).sort().join('|'))
    expect(seen.size).toBeGreaterThan(3)
  })

  it('returns fewer than asked, never duplicates, when the glossary is small or has repeated text', () => {
    const e: Entry[] = [['A', 'same'], ['B', 'same'], ['C', 'other'], ['D', 'other']]
    const d = pickDistractors(e[0], e.slice(1), 3, 1)
    expect(d).toEqual(['other'])
    expect(pickDistractors(e[0], [], 3, 0)).toEqual([])
  })
})

describe('glossary()', () => {
  const items = glossary(entries, { noun: 'part' })
  it('makes unique options and keeps the answer among them', () => {
    for (let r = 0; r < 20; r++) {
      for (const item of items) {
        const q = resolve(item)
        if (q.kind === 'mcq') {
          expect(new Set(q.options).size).toBe(q.options.length)
          expect(q.options.length).toBeGreaterThanOrEqual(2)
        }
      }
    }
  })
  it('explains every multiple-choice and true/false question', () => {
    for (const item of items) {
      const q = resolve(item)
      if (q.kind === 'mcq' || q.kind === 'tf') expect(q.explain, q.prompt).toBeTruthy()
    }
  })
  it('keeps acronyms capitalised in true/false statements', () => {
    const g = glossary([['Mayday', 'VHF call used for distress.'], ['Flare', 'A signal.']], { fillable: false })
    let saw = false
    for (let r = 0; r < 100; r++) {
      const q = resolve(g[0])
      if (q.kind === 'tf' && q.prompt.includes('VHF')) saw = true
      if (q.kind === 'tf') expect(q.prompt).not.toContain('vHF')
    }
    expect(saw).toBe(true)
  })
  it('copes with a single-entry glossary', () => {
    const g = glossary([['Only', 'The only term.']])
    for (let r = 0; r < 30; r++) expect(() => resolve(g[0])).not.toThrow()
  })
  it('a true/false statement is graded consistently with what it says', () => {
    const g = glossary(entries.slice(0, 10), { fillable: false })
    for (let r = 0; r < 200; r++) {
      const q = resolve(g[r % 10])
      if (q.kind !== 'tf') continue
      const term = q.prompt.match(/“(.+?)” means/)![1]
      const def = entry(term)[1].split(/\.\s/)[0].replace(/\.$/, '').toLowerCase() // a long statement is cut to its first sentence
      expect(q.prompt.toLowerCase().includes(def), q.prompt).toBe(q.answer)
    }
  })
})
