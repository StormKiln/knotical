import { describe, expect, it } from 'vitest'
import { SECTIONS } from '.'
import { resolve } from '../quiz/helpers'
import type { MCQ } from '../quiz/types'
import { CONDITIONS, forecastDriftQ, leeShoreDriftQ } from './scenarios-conditions'
import { TIDE_TABLE } from '../visuals/tides'

/** The scenario and why items for weather, seamanship, tides, anchoring and power (#340). */
describe('conditions scenario items (#340)', () => {
  const all = Object.entries(CONDITIONS).flatMap(([section, items]) => items.map(item => ({ section, item })))

  it('adds about 65 items, in the five sections, all wired into the banks', () => {
    expect(all.length).toBeGreaterThanOrEqual(60)
    expect(Object.keys(CONDITIONS).sort()).toEqual(['anchoring', 'power', 'seamanship', 'tides', 'weather'])
    for (const [id, items] of Object.entries(CONDITIONS)) {
      const s = SECTIONS.find(x => x.id === id)!
      for (const it of items) expect(s.bank.items, `${id} bank`).toContain(it)
    }
  })

  it('tags every item with a real lesson, and cites a source in every explanation', () => {
    for (const { section, item } of all) {
      const q = resolve(item)
      const s = SECTIONS.find(x => x.id === section)!
      expect(s.lessons.map(l => l.id), q.prompt).toContain(q.lesson)
      expect(q.explain, q.prompt).toMatch(/\((Course slides|Collision Regulations|Handout|Standard|Small Vessel Regulations)[^)]*\)|The handout’s engine tips|Environment and Climate Change Canada/)
    }
  })

  it('never makes the keyed option the longest', () => {
    for (const { item } of all) {
      if (typeof item === 'function') continue
      const q = item as MCQ
      if (q.kind !== 'mcq') continue
      const others = q.options.filter((_, i) => i !== q.answer).map(o => o.length)
      expect(q.options[q.answer].length, q.prompt).toBeLessThanOrEqual(Math.max(...others))
    }
  })

  it('keeps the tide items in step with the tide table', () => {
    const q = resolve(CONDITIONS.tides.find(i => typeof i !== 'function' && i.kind === 'mcq' && /draws 5 ft/.test(i.prompt))!) as MCQ
    const low = TIDE_TABLE[14][2].h
    expect(q.options[q.answer]).toContain((2 + low).toFixed(1))
    const range = resolve(CONDITIONS.tides.find(i => typeof i !== 'function' && i.kind === 'fill' && /29 July you anchor at the morning high/.test(i.prompt))!)
    expect(range.kind === 'fill' && range.numeric?.value).toBeCloseTo(TIDE_TABLE[29][1].h - TIDE_TABLE[29][2].h, 5)
  })

  it('the generators vary and key the downwind direction', () => {
    const prompts = new Set<string>()
    for (let i = 0; i < 80; i++) {
      const q = resolve(forecastDriftQ) as MCQ
      prompts.add(q.prompt)
      const from = /wind (\w+) 10/.exec(q.prompt)![1]
      expect(q.options[q.answer]).not.toContain(from)
      expect(new Set(q.options).size).toBe(4)
    }
    expect(prompts.size).toBeGreaterThanOrEqual(6)
    const lee = new Set<string>()
    for (let i = 0; i < 60; i++) lee.add(resolve(leeShoreDriftQ).prompt)
    expect(lee.size).toBeGreaterThanOrEqual(3)
  })
})
