import { describe, expect, it } from 'vitest'
import { checkLicence, type Boat } from './licence'

const boat = (o: Partial<Boat> = {}): Boat => ({ type: 'power', length: 5, power: 0, unit: 'hp', big: false, registered: false, from2027: false, ...o })

describe('licence check (#201)', () => {
  it('10 hp is the line: 9.9 hp needs none, 10 hp needs one', () => {
    expect(checkLicence(boat({ power: 9.9 })).verdict).toBe('none')
    expect(checkLicence(boat({ power: 9.9 })).marking).toBe('Nothing to display. It still needs its safety equipment.')
    expect(checkLicence(boat({ power: 10 })).verdict).toBe('licence')
  })

  it('the same line in kilowatts: 7.5 kW', () => {
    expect(checkLicence(boat({ power: 7.4, unit: 'kW' })).verdict).toBe('none')
    expect(checkLicence(boat({ power: 7.5, unit: 'kW' })).verdict).toBe('licence')
  })

  it('a tender with its own 10 hp engine needs its own licence; under 10 hp it needs none', () => {
    const big = checkLicence(boat({ type: 'tender', length: 3, power: 10 }))
    expect(big.verdict).toBe('licence')
    expect(big.rule).toMatch(/its own licence/)
    expect(checkLicence(boat({ type: 'tender', length: 3, power: 6 })).verdict).toBe('none')
  })

  it('an auxiliary sailboat with 15 hp needs a licence now', () => {
    const r = checkLicence(boat({ type: 'sail', length: 8, power: 15 }))
    expect(r.verdict).toBe('licence')
    expect(r.course).toBeNull()
    expect(r.marking).toMatch(/both sides of the bow.*7\.5 cm/)
  })

  it('a sailboat over 6 m with no engine: none before 31 Dec 2027, a licence from then, with the course answer beside it', () => {
    const before = checkLicence(boat({ type: 'sail', length: 7 }))
    expect(before.verdict).toBe('none')
    expect(before.rule).toMatch(/31 December 2027/)
    expect(before.course).toBeNull()
    const after = checkLicence(boat({ type: 'sail', length: 7, from2027: true }))
    expect(after.verdict).toBe('licence')
    expect(after.course?.verdict).toBe('none')
  })

  it('exactly 6 m is not "over 6 m"', () => {
    expect(checkLicence(boat({ type: 'sail', length: 6, from2027: true })).verdict).toBe('none')
    expect(checkLicence(boat({ type: 'sail', length: 6.1, from2027: true })).verdict).toBe('licence')
  })

  it('the 2027 rule is for sailboats only', () => {
    expect(checkLicence(boat({ type: 'power', length: 7, power: 5, from2027: true })).verdict).toBe('none')
    expect(checkLicence(boat({ type: 'paddle', length: 6.5, from2027: true })).verdict).toBe('none')
  })

  it('a registered boat needs no licence, whatever its engine', () => {
    const r = checkLicence(boat({ power: 200, registered: true }))
    expect(r.verdict).toBe('registered')
    expect(r.marking).toMatch(/name and official number/)
    expect(r.course).toBeNull()
  })

  it('15 gross tons or more shows the course answer: must be registered, identified by name', () => {
    for (const registered of [true, false]) {
      const r = checkLicence(boat({ type: 'power', length: 14, power: 300, big: true, registered }))
      expect(r.verdict).toBe(registered ? 'registered' : 'licence')
      expect(r.course?.verdict).toBe('registered')
      expect(r.course?.rule).toMatch(/15 gross tons.*name/)
    }
  })

  it('a canoe or kayak with no motor needs nothing', () => {
    const r = checkLicence(boat({ type: 'paddle', length: 4.9 }))
    expect(r.verdict).toBe('none')
    expect(r.course).toBeNull()
  })
})

describe('generated licence question (#201)', () => {
  it('is keyed once, never above 15 gross tons, and its answer is the helper’s', async () => {
    const { licenceQ } = await import('../content/licenceQ')
    const seen = new Set<string>()
    for (let i = 0; i < 300; i++) {
      const q = licenceQ()
      expect(q.key).toBe('licence:check')
      if (q.kind !== 'mcq') throw new Error('mcq expected')
      expect(new Set(q.options).size).toBe(4)
      expect(q.prompt).toMatch(/under 15 gross tons/)
      expect(q.explain).toBeTruthy()
      seen.add(q.options[q.answer])
    }
    // every verdict comes up
    expect(seen).toEqual(new Set(['Licence required', 'No licence required', 'Registered instead: no licence']))
  })
})
