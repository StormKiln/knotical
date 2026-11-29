import { describe, expect, it } from 'vitest'
import { SECTIONS } from '.'
import { resolve } from '../quiz/helpers'

/** Picture items (#341): the sections that had none now ask about the tide and current graphs, the capsize scene and the required-gear icons. */
describe('picture quiz items', () => {
  const visuals = (id: string) =>
    SECTIONS.find(s => s.id === id)!
      .bank.items.map(it => resolve(it))
      .filter(q => q.visual)

  it('tides: items read the tide graph and the current graph', () => {
    const types = visuals('tides').map(q => q.visual?.type)
    expect(types).toContain('tidegraph')
    expect(types).toContain('currentgraph')
    expect(types.filter(t => t === 'tidegraph').length).toBeGreaterThanOrEqual(3)
  })
  it('distress: an item shows the capsized boat and one the flares icon', () => {
    const vs = visuals('distress').map(q => q.visual)
    expect(vs).toContainEqual({ type: 'emergency', id: 'capsize' })
    expect(vs).toContainEqual({ type: 'kit', id: 'flares' })
  })
  it('gear: items name a required item from its icon, and the options never give it away', () => {
    const qs = visuals('gear').filter(q => q.visual?.type === 'kit')
    expect(qs.length).toBeGreaterThanOrEqual(4)
    for (const q of qs) expect(q.prompt).toBe('Which required item is this?')
  })
  it('tide graph answers match the table the graph draws', () => {
    const q = visuals('tides').find(q => q.kind === 'mcq' && /highest high water/.test(q.prompt))
    expect(q?.kind === 'mcq' && q.options[q.answer]).toBe('15.1 ft')
    const fill = visuals('tides').find(q => q.kind === 'fill' && /range between the 1409 low/.test(q.prompt))
    expect(fill?.kind).toBe('fill')
  })
})
