import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { SECTIONS, sectionById } from '../content'

/** Every in-lesson cross-link, as [from, to section, to lesson]. */
const links = SECTIONS.flatMap(s =>
  s.lessons.flatMap(l => {
    const html = renderToStaticMarkup(<MemoryRouter>{l.body}</MemoryRouter>)
    return [...html.matchAll(/href="\/s\/([a-z]+)\?lesson=([a-z0-9-]+)"/g)].map(m => [`${s.id}/${l.id}`, m[1], m[2]] as const)
  }),
)

describe('cross-links between lessons', () => {
  it('finds the cross-links', () => expect(links.length).toBeGreaterThan(20))

  it.each(links)('%s → %s/%s resolves', (_from, sec, lesson) => {
    const s = sectionById(sec)
    expect(s, sec).toBeDefined()
    expect(s!.lessons.some(l => l.id === lesson), `${sec}?lesson=${lesson}`).toBe(true)
  })

  it('links the duplicated topics to their one home (#273)', () => {
    const has = (from: string, to: string) => links.some(([f, s, l]) => f === from && `${s}/${l}` === to)
    expect(has('undersail/prelims', 'gear/pfd')).toBe(true)
    expect(has('gear/pfd', 'undersail/prelims')).toBe(true)
    expect(has('undersail/cob-return', 'undersail/prelims')).toBe(true)
    expect(has('parts/rigging', 'seamanship/reef')).toBe(true)
    expect(has('parts/sails', 'seamanship/reef')).toBe(true)
    expect(has('gear/recommended', 'hazards/compass')).toBe(true)
    expect(has('gear/pfd', 'cold/hypothermia')).toBe(true)
    expect(has('rules/giveway', 'rules/conduct')).toBe(true)
    expect(has('sailing/circle', 'sailing/bythelee')).toBe(true)
  })
})
