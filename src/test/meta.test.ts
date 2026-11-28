import { describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { SECTION_META } from '../content/meta'

describe('section meta', () => {
  it('matches SECTIONS in order and fields', () => {
    expect(SECTION_META).toHaveLength(SECTIONS.length)
    SECTIONS.forEach((s, i) => {
      const { id, title, short, summary, standard } = s
      expect(SECTION_META[i]).toEqual({ id, title, short, summary, standard })
    })
  })
})
