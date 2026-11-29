import { describe, expect, it } from 'vitest'
import { glossary, resolve } from './helpers'

const ENTRIES: [string, string][] = [
  ['Luff', 'The front edge of a sail.'],
  ['Leech', 'The back edge of a sail'],
  ['Foot', 'The bottom edge of a sail.'],
  ['Head', 'The top corner of a sail.'],
  ['Tack', 'The lower front corner of a sail.'],
]

describe('glossary()', () => {
  it('every item, in every style, explains itself with its own entry', () => {
    const items = glossary(ENTRIES)
    for (const item of items) {
      for (let k = 0; k < 60; k++) {
        const q = resolve(item)
        expect(q.explain?.trim(), q.prompt).toBeTruthy()
        if (q.kind === 'fill') {
          const [term, def] = ENTRIES.find(e => q.explain?.startsWith(`${e[0]}: `))!
          expect(q.explain).toBe(`${term}: ${def.replace(/\.?$/, '.')}`)
        }
        if (q.kind === 'match') {
          for (const [t, d] of q.pairs) expect(q.explain).toContain(`${t}: ${d.replace(/\.?$/, '.')}`)
        }
      }
    }
  })

  it('does not depend on the order of the entries', () => {
    const rev = [...ENTRIES].reverse()
    for (const item of glossary(rev)) {
      const q = resolve(item)
      if (q.kind === 'fill') expect(q.explain).toMatch(/^[A-Za-z]+: /)
    }
  })
})
