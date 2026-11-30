import { describe, expect, it } from 'vitest'
import { SCENARIOS_CHARTCREW } from './scenarios-chartcrew'
import { SECTIONS } from '.'
import { lessonTag, resolve } from '../quiz/helpers'
import { gradeFill } from '../quiz/grade'
import type { Fill, MCQ } from '../quiz/types'

/** The round-two scenario and why items for charts, hazards, crew and seamanship (#340). */
const all = Object.entries(SCENARIOS_CHARTCREW).flatMap(([sec, items]) => items.map(item => ({ sec, item })))
const gens = all.filter(a => typeof a.item === 'function').map(a => a.item as () => Fill)
const CITE = /\((?:Collision Regulations|Course slides|Handout|Chart No\. 1|Standard)[^)]*\)/

describe('chart, hazard, crew and seamanship scenario items (#340)', () => {
  it('adds about 50 items across the four sections, each wired in, tagged with a lesson of its section and explained with a citation', () => {
    expect(Object.keys(SCENARIOS_CHARTCREW).sort()).toEqual(['charts', 'crew', 'hazards', 'seamanship'])
    expect(all.length).toBeGreaterThanOrEqual(45)
    for (const { sec, item } of all) {
      const section = SECTIONS.find(s => s.id === sec)!
      expect(section.bank.items, `${sec}: wired into the section`).toContain(item)
      const q = resolve(item)
      expect(section.lessons.map(l => l.id), q.prompt).toContain(lessonTag(item))
      expect(q.explain, q.prompt).toMatch(CITE)
    }
  })

  it('never makes the keyed option the longest or repeats an option', () => {
    const bad: string[] = []
    for (const { item } of all)
      for (let i = 0; i < (typeof item === 'function' ? 40 : 1); i++) {
        const q = resolve(item)
        if (q.kind !== 'mcq') continue
        const key = q.options[q.answer]
        if (Math.max(...q.options.map(o => o.length)) <= key.length) bad.push(`longest key: ${q.prompt}`)
        if (new Set(q.options).size !== q.options.length) bad.push(`duplicate option: ${q.prompt}`)
      }
    expect([...new Set(bad)]).toEqual([])
  })

  it('every generator draws at least two different questions', () => {
    for (const g of gens) {
      const seen = new Set(Array.from({ length: 80 }, () => { const q = resolve(g); return q.prompt + ('options' in q ? q.options.join('|') : '') }))
      expect(seen.size, resolve(g).prompt).toBeGreaterThanOrEqual(2)
    }
  })

  it('the numeric generators accept their own answer and work out the right figure', () => {
    for (let i = 0; i < 150; i++)
      for (const g of gens) {
        const q = resolve(g) as Fill
        if (q.kind !== 'fill' || !q.numeric) continue
        expect(gradeFill(q, String(q.numeric.value)), q.prompt).toBe(true)
        const scale = q.prompt.match(/1:([\d ]+)\. You measure (\d+) cm/)
        if (scale) expect(q.numeric.value).toBe((Number(scale[2]) * Number(scale[1].replace(/ /g, ''))) / 100)
        const iso = q.prompt.match(/Iso W (\d+)s/)
        if (iso) expect(q.numeric.value * 2).toBe(Number(iso[1]))
        const rose = q.prompt.match(/shows (\d+)° west variation.*along (\d+)°/)
        if (rose) expect(q.numeric.value).toBe((Number(rose[1]) + Number(rose[2])) % 360)
      }
  })

  it('the ground-manoeuvre generator keys a tack when beating and a gybe when running', () => {
    const gen = gens.find(g => resolve(g).prompt.includes('soft sandy shoal'))!
    for (let i = 0; i < 60; i++) {
      const q = resolve(gen) as unknown as MCQ
      expect(q.options[q.answer]).toBe(q.prompt.includes('beating') ? 'A quick tack' : 'A quick gybe')
    }
  })

  it('the helm-call generator keys the right action for each call', () => {
    const gen = gens.find(g => resolve(g).prompt.includes('the helm calls'))!
    const want: Record<string, string> = { 'Ease sheets': 'Let the sheets out', 'Harden sheets': 'Pull the sheets in', 'Head up': 'Steer closer to the wind', 'Bear away': 'Steer further from the wind' }
    for (let i = 0; i < 80; i++) {
      const q = resolve(gen) as unknown as MCQ
      const call = q.prompt.match(/calls “([^”]+)”/)![1]
      expect(q.options[q.answer]).toBe(want[call])
    }
  })
})
