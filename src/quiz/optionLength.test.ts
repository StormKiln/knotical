import { describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import type { MCQ, Question } from './types'

/** The hand-written multiple-choice items of a section (generators are checked on their own). */
const handWritten = (items: readonly unknown[]) => items.filter((i): i is MCQ => typeof i !== 'function' && (i as Question).kind === 'mcq')

const keyedIsLongest = (q: MCQ) => {
  const len = q.options.map(o => o.length)
  const key = len[q.answer]
  return len.every((l, i) => i === q.answer || l < key)
}

describe('the keyed option is not the longest (#352)', () => {
  const rows = SECTIONS.map(s => {
    const mcqs = handWritten(s.bank.items)
    return { id: s.id, n: mcqs.length, longest: mcqs.filter(keyedIsLongest).length }
  })
  const n = rows.reduce((a, r) => a + r.n, 0)
  const longest = rows.reduce((a, r) => a + r.longest, 0)

  it('is the longest option in at most 35% of the hand-written items (chance is 25%)', () => {
    expect(n).toBeGreaterThan(300)
    expect(longest / n, `${longest} of ${n}`).toBeLessThanOrEqual(0.35)
  })

  it('is the longest option in at most 45% of any section’s items', () => {
    for (const r of rows.filter(r => r.n >= 8)) expect(r.longest / r.n, `${r.id}: ${r.longest} of ${r.n}`).toBeLessThanOrEqual(0.45)
  })

  it('is not the longest by more than half again in any item', () => {
    for (const s of SECTIONS)
      for (const q of handWritten(s.bank.items)) {
        const others = q.options.filter((_, i) => i !== q.answer).map(o => o.length)
        const second = Math.max(...others)
        if (keyedIsLongest(q) && second >= 12) expect(q.options[q.answer].length / second, `${s.id}: ${q.prompt}`).toBeLessThanOrEqual(1.5)
      }
  })
})
