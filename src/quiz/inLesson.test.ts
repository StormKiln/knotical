import { describe, expect, it } from 'vitest'
import { inLesson, mc } from './helpers'
import { SECTIONS } from '../content'
import type { Question } from './types'

describe('inLesson', () => {
  it('tags static items and generators', () => {
    const [a, b] = inLesson('tides', [mc('Q?', 'yes', ['no']), () => mc('G?', 'yes', ['no'])])
    expect((a as Question).lesson).toBe('tides')
    expect((b as () => Question)().lesson).toBe('tides')
  })

  it('every tagged question names a lesson in its own section', () => {
    for (const s of SECTIONS) {
      const ids = new Set(s.lessons.map(l => l.id))
      for (const item of s.bank.items) {
        const q = typeof item === 'function' ? item() : item
        if (q.lesson) expect(ids.has(q.lesson), `${s.id}: ${q.prompt} -> ${q.lesson}`).toBe(true)
      }
    }
  })
})
