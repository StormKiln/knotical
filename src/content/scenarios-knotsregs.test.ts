import { describe, expect, it } from 'vitest'
import { SCENARIOS_KNOTSREGS } from './scenarios-knotsregs'
import { SECTIONS } from '.'
import { lessonTag, resolve } from '../quiz/helpers'
import { gradeFill } from '../quiz/grade'
import type { Fill, MCQ } from '../quiz/types'

/** The scenario and why items for knots, distress, regulations, cold water and parts (#340). */
const all = Object.entries(SCENARIOS_KNOTSREGS).flatMap(([sec, items]) => items.map(item => ({ sec, item })))

describe('knots, safety and regulations scenario items (#340)', () => {
  it('adds about 40 items, each wired to a lesson of its own section with an explanation and a citation', () => {
    expect(all.length).toBeGreaterThanOrEqual(38)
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
      const seen = new Set(Array.from({ length: 60 }, () => { const q = resolve(item); return q.prompt + ('options' in q ? q.options.join('|') : '') }))
      expect(seen.size, resolve(item).prompt).toBeGreaterThanOrEqual(2)
    }
  })

  it('the engine-pair generator keys a licence only when the engines total 10 hp', () => {
    const gen = SCENARIOS_KNOTSREGS.regs.find(i => typeof i === 'function')!
    for (let i = 0; i < 80; i++) {
      const q = resolve(gen) as MCQ
      const [, a, b] = q.prompt.match(/(\d+) hp and (\d+) hp/)!
      expect(q.options[q.answer].startsWith(Number(a) + Number(b) >= 10 ? 'Yes' : 'No')).toBe(true)
    }
  })

  it('the flare-age generator accepts 4 minus the age', () => {
    const gen = SCENARIOS_KNOTSREGS.distress.find(i => typeof i === 'function')!
    for (let i = 0; i < 40; i++) {
      const q = resolve(gen) as Fill
      const age = Number(q.prompt.match(/manufactured (\d+) year/)![1])
      expect(gradeFill(q, String(4 - age))).toBe(true)
      expect(gradeFill(q, String(age + 1))).toBe(age + 1 === 4 - age)
    }
  })
})
