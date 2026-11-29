import { describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { ascendingOrder } from './ordered'
import { resolve } from './helpers'
import type { MCQ } from './types'

describe('numeric options are ordered, not shuffled (#357)', () => {
  it('sorts bands, sizes, Rule numbers and ratios ascending', () => {
    const ord = (o: string[]) => ascendingOrder(o)?.map(i => o[i])
    expect(ord(['34 to 47 knots', '20 to 33 knots', '48 to 63 knots', '12 to 19 knots'])).toEqual(['12 to 19 knots', '20 to 33 knots', '34 to 47 knots', '48 to 63 knots'])
    expect(ord(['Rule 10: Traffic separation schemes', 'Rule 6: Safe speed', 'Rule 9: Narrow channels'])).toEqual(['Rule 6: Safe speed', 'Rule 9: Narrow channels', 'Rule 10: Traffic separation schemes'])
    expect(ord(['5BC', '10BC', '2A', '20ABC'])).toEqual(['2A', '5BC', '10BC', '20ABC'])
    expect(ord(['1:1 000 000', '1:20 000', '1:350 000'])).toEqual(['1:20 000', '1:350 000', '1:1 000 000'])
    expect(ord(['12 to 19 knots', 'Under 12 knots', '20 to 33 knots', '5 to 10 knots'])).toEqual(['5 to 10 knots', 'Under 12 knots', '12 to 19 knots', '20 to 33 knots'])
    expect(ord(['2000 m (6500 ft)', '7000 m (23,000 ft)', '500 m (1600 ft)'])).toEqual(['500 m (1600 ft)', '2000 m (6500 ft)', '7000 m (23,000 ft)'])
  })

  it('leaves prose and tied leading numbers alone', () => {
    expect(ascendingOrder(['Fixed', '20 knots', '30 knots'])).toBeNull()
    expect(ascendingOrder(['1 minute of cold shock', '1 hour of cold shock'])).toBeNull()
  })

  it('keeps the keyed answer through the sort, and keepOrder opts out', () => {
    const q: MCQ = { kind: 'mcq', prompt: 'x', options: ['34 to 47 knots', '20 to 33 knots', '48 to 63 knots'], answer: 0 }
    for (let i = 0; i < 20; i++) {
      const r = resolve(q) as MCQ
      expect(r.options).toEqual(['20 to 33 knots', '34 to 47 knots', '48 to 63 knots'])
      expect(r.options[r.answer]).toBe('34 to 47 knots')
    }
    expect((resolve({ ...q, keepOrder: true }) as MCQ).options).toEqual(q.options)
  })

  it('every numeric mcq in the bank is offered in ascending order', () => {
    let seen = 0
    for (const s of SECTIONS)
      for (const it of s.bank.items) {
        const q = resolve(it)
        if (q.kind !== 'mcq' || q.keepOrder) continue
        const order = ascendingOrder(q.options)
        if (!order) continue
        seen++
        expect(order, `${s.id}: ${q.prompt}`).toEqual(q.options.map((_, i) => i))
      }
    expect(seen).toBeGreaterThan(12)
  })
})
