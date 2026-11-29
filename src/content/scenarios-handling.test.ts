import { describe, expect, it } from 'vitest'
import { SECTIONS } from '.'
import { lessonTag, resolve } from '../quiz/helpers'
import { SCENARIOS_HANDLING, headsailSceneQ, knotJobQ, leewayTrackQ, tackOrGybeQ } from './scenarios-handling'

/** Scenario and why items for the handling sections (#340). */
const all = Object.entries(SCENARIOS_HANDLING).flatMap(([section, items]) => items.map(item => ({ section, item })))
const lessons = (id: string) => new Set(SECTIONS.find(s => s.id === id)!.lessons.flatMap(l => [l.id, ...(l.aliases ?? [])]))

describe('handling scenario items (#340)', () => {
  it('adds about 65 items across the five sections', () => {
    expect(Object.keys(SCENARIOS_HANDLING).sort()).toEqual(['crew', 'knots', 'parts', 'sailing', 'undersail'])
    expect(all.length).toBeGreaterThanOrEqual(60)
  })
  it('puts every item in a real lesson of its section and wires it into the bank', () => {
    for (const { section, item } of all) {
      expect(lessons(section).has(lessonTag(item) ?? 'none'), `${section}: ${lessonTag(item)}`).toBe(true)
      expect(SECTIONS.find(s => s.id === section)!.bank.items).toContain(item)
    }
  })
  it('never makes the keyed option the longest, and cites a source', () => {
    const bad: string[] = []
    for (const { item } of all)
      for (let i = 0; i < (typeof item === 'function' ? 40 : 1); i++) {
        const q = resolve(item)
        if (q.kind === 'mcq') {
          const key = q.options[q.answer]
          if (Math.max(...q.options.map(o => o.length)) <= key.length) bad.push(`longest key: ${q.prompt}`)
          if (new Set(q.options).size !== q.options.length) bad.push(`duplicate option: ${q.prompt}`)
        }
        if (!/\((?:Course slides|Course quiz|Standard|Handout|Collision Regulations|Small Vessel Regulations|Canada Shipping Act)[^)]*\)/.test(q.explain ?? '')) bad.push(`no citation: ${q.prompt}`)
      }
    expect([...new Set(bad)]).toEqual([])
  })
  it('has the generators vary their output', () => {
    const n = (g: Parameters<typeof resolve>[0]) => new Set(Array.from({ length: 300 }, () => resolve(g).prompt)).size
    expect(n(headsailSceneQ)).toBeGreaterThanOrEqual(3)
    expect(n(leewayTrackQ)).toBe(4)
    expect(n(tackOrGybeQ)).toBeGreaterThanOrEqual(3)
    expect(n(knotJobQ)).toBeGreaterThanOrEqual(8)
  })
  it('keeps the leeway answer on the lee side', () => {
    for (let i = 0; i < 80; i++) {
      const q = resolve(leewayTrackQ)
      if (q.kind !== 'mcq') throw new Error('mcq expected')
      const [, head, from] = q.prompt.match(/due (\w+) in a (\w+)erly/)!
      const lee = from === 'west' ? 'east' : 'west'
      expect(q.options[q.answer]).toBe(`A little to the ${lee} of ${head}`)
    }
  })
  it('names the knot that the scenario describes', () => {
    const pairs: [RegExp, string][] = [[/rope clutch|fairlead/, 'Figure eight'], [/thinner|different thickness/, 'Double sheet bend'], [/clew|jam/, 'Bowline'], [/tiller/, 'Clove hitch'], [/override/, 'Rolling hitch'], [/ends of a sail tie/, 'Reef knot']]
    for (let i = 0; i < 200; i++) {
      const q = resolve(knotJobQ)
      if (q.kind !== 'mcq') throw new Error('mcq expected')
      const [, want] = pairs.find(([re]) => re.test(q.prompt))!
      expect(q.options[q.answer], q.prompt).toBe(want)
    }
  })
})
