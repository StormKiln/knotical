import { describe, expect, it } from 'vitest'
import { SECTIONS } from '.'
import { SCENARIOS_SAFETY, licenceHpQ, rodeScenarioQ } from './scenarios-safety'
import { resolve } from '../quiz/helpers'

describe('safety scenario items (#340)', () => {
  const items = Object.entries(SCENARIOS_SAFETY).flatMap(([id, list]) => list.map(item => ({ id, item })))
  it('adds about 60 items, each wired to a real lesson of its section', () => {
    expect(items.length).toBeGreaterThanOrEqual(60)
    for (const { id, item } of items) {
      const q = resolve(item)
      const sec = SECTIONS.find(s => s.id === id)!
      expect(sec.bank.items.includes(item), `${id}: ${q.prompt}`).toBe(true)
      expect(sec.lessons.map(l => l.id), `${id}: ${q.prompt}`).toContain(q.lesson)
      expect(q.explain, q.prompt).toBeTruthy()
    }
  })
  it('never makes the key the longest option', () => {
    const bad: string[] = []
    for (const { item } of items) {
      const q = resolve(item)
      if (q.kind !== 'mcq') continue
      const key = q.options[q.answer].length
      const others = q.options.filter((_, i) => i !== q.answer)
      if (Math.max(...others.map(o => o.length)) < key) bad.push(q.prompt.slice(0, 70))
    }
    expect(bad).toEqual([])
  })
  it('rode generator follows the 15 m / 30 m rule', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 80; i++) {
      const q = rodeScenarioQ()
      if (q.kind !== 'fill' || !q.numeric) throw new Error('expected a numeric fill')
      const len = Number(/checking a ([\d.]+) m/.exec(q.prompt)![1])
      expect(q.numeric.value).toBe(len <= 9 ? 15 : 30)
      seen.add(q.prompt)
    }
    expect(seen.size).toBeGreaterThanOrEqual(5)
  })
  it('licence generator follows the 10 hp line', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const q = licenceHpQ()
      if (q.kind !== 'mcq') throw new Error('expected mcq')
      const hp = Number(/with a (\d+) hp/.exec(q.prompt)![1])
      expect(q.options[q.answer].startsWith(hp >= 10 ? 'Yes' : 'No'), q.prompt).toBe(true)
      seen.add(q.prompt)
    }
    expect(seen.size).toBeGreaterThanOrEqual(4)
  })
})
