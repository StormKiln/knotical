import { describe, expect, it } from 'vitest'
import { SCENARIOS_FINAL } from './scenarios-final'
import { SECTIONS } from '.'
import { lessonTag, resolve } from '../quiz/helpers'
import { gradeFill } from '../quiz/grade'
import type { Fill, MCQ } from '../quiz/types'

/** The scenario and why items for parts, knots, charts, hazards, tides and buoys (#340, round three). */
const all = Object.entries(SCENARIOS_FINAL).flatMap(([sec, items]) => items.map(item => ({ sec, item })))

describe('round three scenario and why items (#340)', () => {
  it('adds about 35 items, each wired to a lesson of its own section with an explanation and a citation', () => {
    expect(all.length).toBeGreaterThanOrEqual(34)
    for (const { sec, item } of all) {
      const section = SECTIONS.find(s => s.id === sec)!
      expect(section.bank.items, `${sec}: wired into the section`).toContain(item)
      const q = resolve(item)
      expect(section.lessons.map(l => l.id), q.prompt).toContain(lessonTag(item))
      expect(q.explain, q.prompt).toBeTruthy()
      expect(q.explain, q.prompt).toMatch(/\((?:Collision Regulations|Small Vessel Regulations|Navigation Safety Regulations|Course slides|Handout|Standard)[^)]*\)/)
    }
  })

  it('every generator draws at least two different questions', () => {
    for (const { item } of all.filter(a => typeof a.item === 'function')) {
      const seen = new Set(Array.from({ length: 80 }, () => { const q = resolve(item); return q.prompt + ('options' in q ? q.options.join('|') : '') }))
      expect(seen.size, resolve(item).prompt).toBeGreaterThanOrEqual(2)
    }
  })

  it('the fathom generator accepts fathoms times six, plus feet, less the draft', () => {
    const gen = SCENARIOS_FINAL.charts.find(i => typeof i === 'function')!
    for (let i = 0; i < 80; i++) {
      const q = resolve(gen) as Fill
      const [, draft, f, r] = q.prompt.match(/draws (\d+) ft.*printed (\d)([₀-₅])/)!
      const feet = '₀₁₂₃₄₅'.indexOf(r)
      const under = Number(f) * 6 + feet - Number(draft)
      expect(under).toBeGreaterThan(0)
      expect(gradeFill(q, String(under))).toBe(true)
      expect(gradeFill(q, String(under + 3))).toBe(false)
    }
  })

  it('the current-arrow generator keys flood for a feathered arrow and ebb for a plain one', () => {
    const gens = SCENARIOS_FINAL.charts.filter(i => typeof i === 'function')
    const gen = gens[1]
    for (let i = 0; i < 80; i++) {
      const q = resolve(gen) as MCQ
      const feathered = /a feathered arrow/.test(q.prompt)
      expect(q.options[q.answer].startsWith(feathered ? 'Flood' : 'Ebb')).toBe(true)
      expect(q.options.filter(o => /^(Flood|Ebb) current/.test(o))).toHaveLength(2)
    }
  })
})
