import { describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { SECTION_META } from '../content/meta'

describe('section meta', () => {
  it('is the single source: every meta id has a section, in the same order, carrying the same fields', () => {
    expect(SECTIONS.map(s => s.id)).toEqual(SECTION_META.map(m => m.id))
    SECTIONS.forEach((s, i) => {
      const { id, title, short, summary, standard } = s
      expect(SECTION_META[i]).toEqual({ id, title, short, summary, standard })
    })
  })
})
