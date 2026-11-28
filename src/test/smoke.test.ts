import { describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'

describe('content', () => {
  it('has twenty sections with unique ids', () => {
    expect(SECTIONS).toHaveLength(20)
    expect(new Set(SECTIONS.map(s => s.id)).size).toBe(20)
  })

  it('every section has lessons and a question bank', () => {
    for (const s of SECTIONS) {
      expect(s.lessons.length, s.id).toBeGreaterThan(0)
      expect(s.bank.items.length, s.id).toBeGreaterThan(0)
    }
  })

  it('lesson ids are unique within each section (deep links and the table of contents use them)', () => {
    for (const s of SECTIONS) {
      const ids = s.lessons.map(l => l.id)
      expect(new Set(ids).size, `${s.id}: duplicate lesson id`).toBe(ids.length)
    }
  })
})
