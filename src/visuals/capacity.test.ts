import { describe, expect, it } from 'vitest'
import { checkLoad, grossSum, PLATE, type Load } from './capacity'

const load = (o: Partial<Load> = {}): Load => ({ people: [75, 75, 75, 75], gear: 50, fuel: 40, engine: { kg: 120, hp: 60 }, ...o })

describe('checkLoad (#200)', () => {
  it('a sensible load is within every limit', () => {
    const c = checkLoad(PLATE, load())
    expect(c.ok).toBe(true)
    expect(c.reasons).toEqual([])
    expect(c.gross.value).toBe(300 + 50 + 30 + 120)
  })

  it('exactly at each limit is still within it', () => {
    const c = checkLoad(PLATE, { people: [75, 75, 75, 75, 75, 75], gear: 0, fuel: 0, engine: { kg: 230, hp: 90 } })
    expect(c.persons.value).toBe(6)
    expect(c.personWeight.value).toBe(450)
    expect(c.gross.value).toBe(680)
    expect(c.power.value).toBe(90)
    expect(c.ok).toBe(true)
  })

  it('seven light people: over the person limit even though the weight fits', () => {
    const c = checkLoad(PLATE, load({ people: Array(7).fill(60), engine: { kg: 40, hp: 15 }, gear: 20, fuel: 20 }))
    expect(c.persons.over).toBe(true)
    expect(c.personWeight.over).toBe(false)
    expect(c.gross.over).toBe(false)
    expect(c.reasons).toEqual(['7 people: over the 6-person limit even though their weight fits.'])
  })

  it('the people alone too heavy', () => {
    const c = checkLoad(PLATE, load({ people: [100, 100, 100, 100, 100], engine: { kg: 40, hp: 15 }, gear: 0, fuel: 0 }))
    expect(c.personWeight.over).toBe(true)
    expect(c.persons.over).toBe(false)
  })

  it('the engine and fuel push the gross load over while the people fit', () => {
    const c = checkLoad(PLATE, load({ people: [80, 80, 80, 80, 80], gear: 80, fuel: 60, engine: { kg: 170, hp: 90 } }))
    expect(c.persons.over || c.personWeight.over || c.power.over).toBe(false)
    expect(c.gross.over).toBe(true)
    expect(c.reasons).toEqual(['Gross load 695 kg: over 680 kg. The engine, fuel and gear count too, not just the people.'])
    expect(grossSum(c)).toBe('people 400 + gear 80 + fuel 45 + engine 170 = 695 kg')
  })

  it('too powerful an engine', () => {
    const c = checkLoad(PLATE, load({ engine: { kg: 150, hp: 115 } }))
    expect(c.power.over).toBe(true)
    expect(c.reasons).toEqual(['A 115 hp engine: over the 90 hp (67 kW) limit.'])
  })
})

describe('generated capacity question (#200)', () => {
  it('breaks at most one limit, keys once, and shows the sum', async () => {
    const { capacityQ } = await import('../content/capacityQ')
    const seen = new Set<string>()
    for (let i = 0; i < 300; i++) {
      const q = capacityQ()
      expect(q.key).toBe('capacity:check')
      if (q.kind !== 'mcq') throw new Error('mcq expected')
      expect(q.options).toHaveLength(4)
      expect(q.explain).toMatch(/people \d+ \+ gear \d+ \+ fuel \d+ \+ engine \d+ = \d+ kg/)
      seen.add(q.options[q.answer])
    }
    expect(seen.size).toBe(4)
  })
})
