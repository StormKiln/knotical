import { describe, expect, it } from 'vitest'
import { SCENARIOS_NAV } from './scenarios-nav'
import { SECTIONS } from '.'
import { lessonTag, resolve } from '../quiz/helpers'
import { gradeFill } from '../quiz/grade'
import type { Fill, MCQ } from '../quiz/types'

/** The scenario and why items for lights, rules, buoys, charts and radio (#340). */
const all = Object.entries(SCENARIOS_NAV).flatMap(([sec, items]) => items.map(item => ({ sec, item })))

describe('navigation scenario items (#340)', () => {
  it('adds about 65 items, every one tagged with a lesson of its own section and carrying an explanation', () => {
    expect(all.length).toBeGreaterThanOrEqual(60)
    for (const { sec, item } of all) {
      const section = SECTIONS.find(s => s.id === sec)!
      expect(section.bank.items, `${sec}: wired into the section`).toContain(item)
      const q = resolve(item)
      expect(q.explain, q.prompt).toBeTruthy()
      expect(q.explain, q.prompt).toMatch(/\((?:Collision Regulations|Course slides|Canadian Aids to Navigation System|Chart No\. 1|Handout|Standard)[^)]*\)/)
      expect(lessonTag(item), q.prompt).toBeTruthy()
    }
  })

  it('every generator draws at least two different questions', () => {
    for (const { item } of all.filter(a => typeof a.item === 'function')) {
      const seen = new Set(Array.from({ length: 60 }, () => { const q = resolve(item); return q.prompt + ('options' in q ? q.options.join('|') : '') }))
      expect(seen.size, resolve(item).prompt).toBeGreaterThanOrEqual(2)
    }
  })

  it('the lights-from-a-bearing generator keys the right lights for each angle', () => {
    const gen = SCENARIOS_NAV.lights.find(i => typeof i === 'function')!
    for (let i = 0; i < 80; i++) {
      const q = resolve(gen) as MCQ
      const m = q.prompt.match(/(?:from a spot (directly ahead|directly astern|(\d+)° on its (port|starboard) side))/)!
      const key = q.options[q.answer]
      if (m[1] === 'directly ahead') expect(key).toMatch(/Red and green sidelights/)
      else if (m[1] === 'directly astern' || Number(m[2]) > 112.5) expect(key).toBe('Its white sternlight only')
      else expect(key).toMatch(m[3] === 'port' ? /red sidelight/ : /green sidelight/)
    }
  })

  it('the keel clearance and latitude generators accept their answer and stay on the chart', () => {
    const gens = Object.values(SCENARIOS_NAV).flat().filter(i => typeof i === 'function')
    for (let i = 0; i < 100; i++)
      for (const g of gens) {
        const q = resolve(g)
        if (q.kind !== 'fill' || !q.numeric) continue
        expect(gradeFill(q as Fill, String(q.numeric.value))).toBe(true)
        const lat = q.prompt.match(/45°(\d+)′N to 45°(\d+)′N/)
        if (lat) expect(Number(lat[2])).toBeLessThan(60)
      }
  })
})
