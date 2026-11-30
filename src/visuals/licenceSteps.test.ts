import { describe, expect, it } from 'vitest'
import { HP_LIMIT, KW_LIMIT, SAIL_LENGTH_LIMIT, SOURCES } from './licence'
import { ACTS } from '../content/terms'
import { NO_ANSWERS, OPERATOR_REGULATION, clearFrom, needsDate, nextStep, parseNumber, resultFor, stepsFor, type Answers } from './licenceSteps'
import { PAIRS, isMatch } from './actMatch'

const full = (o: Partial<Answers>): Answers => ({ ...NO_ANSWERS, type: 'power', length: 5, power: 0, registered: false, big: false, ...o })

describe('licence decision tree (#421)', () => {
  it('asks the questions in order and lands when they are answered', () => {
    expect(nextStep(NO_ANSWERS)).toBe('type')
    expect(nextStep({ ...NO_ANSWERS, type: 'sail' })).toBe('length')
    expect(nextStep({ ...NO_ANSWERS, type: 'sail', length: 8, power: 0 })).toBe('registered')
    expect(resultFor({ ...NO_ANSWERS, type: 'sail' })).toBeNull()
    expect(nextStep(full({}))).toBeNull()
  })

  it('the engine boundary is 10 hp and 7.5 kW, taken from licence.ts', () => {
    expect(resultFor(full({ power: HP_LIMIT - 0.1 }))!.verdict).toBe('none')
    expect(resultFor(full({ power: HP_LIMIT }))!.verdict).toBe('licence')
    expect(resultFor(full({ unit: 'kW', power: KW_LIMIT - 0.01 }))!.verdict).toBe('none')
    expect(resultFor(full({ unit: 'kW', power: KW_LIMIT }))!.verdict).toBe('licence')
  })

  it('the sailboat length boundary is over 6 m, and the date question appears only when it matters', () => {
    const sail = (o: Partial<Answers>) => full({ type: 'sail', ...o })
    expect(needsDate(sail({ length: SAIL_LENGTH_LIMIT }))).toBe(false)
    expect(needsDate(sail({ length: SAIL_LENGTH_LIMIT + 0.1 }))).toBe(true)
    expect(needsDate(sail({ length: 8, power: HP_LIMIT }))).toBe(false)
    expect(needsDate(sail({ length: 8, registered: true }))).toBe(false)
    expect(needsDate(full({ type: 'power', length: 8 }))).toBe(false)
    expect(stepsFor(sail({ length: 8 }))).toContain('when')
    // the date question is asked, then the tree lands
    expect(nextStep(sail({ length: 8 }))).toBe('when')
    expect(resultFor(sail({ length: 8, from2027: false }))!.verdict).toBe('none')
    expect(resultFor(sail({ length: 8, from2027: true }))!.verdict).toBe('licence')
    // exactly 6 m is not over 6 m: no licence even after the date
    expect(resultFor(sail({ length: SAIL_LENGTH_LIMIT, from2027: true }))!.verdict).toBe('none')
    expect(resultFor(sail({ length: SAIL_LENGTH_LIMIT + 0.1, from2027: true }))!.verdict).toBe('licence')
    // a typed figure just over a line is printed as typed, not rounded back onto it
    expect(resultFor(sail({ length: 6.04, from2027: true }))!.rule).toContain('6.04 m')
    expect(resultFor(full({ power: 9.96 }))!.rule).toContain('9.96 hp is under 10 hp')
  })

  it('a registered boat is registered instead, whatever its engine', () => {
    const r = resultFor(full({ registered: true, power: 400 }))!
    expect(r.verdict).toBe('registered')
    expect(r.cite).toBe(SOURCES.registration)
  })

  it('cites the lesson’s sources and flags the course answer where it differs', () => {
    const lic = resultFor(full({ power: 15 }))!
    expect(lic.cite).toBe(SOURCES.licence)
    const sail = resultFor(full({ type: 'sail', length: 8, from2027: true }))!
    expect(sail.cite).toContain(SOURCES.sailboat2027)
    expect(resultFor(full({ power: 15, big: true }))!.course).not.toBeNull()
    expect(resultFor(full({ power: 15 }))!.course).toBeNull()
  })

  it('gives the operator note in the lesson’s words, under a regulation the lesson lists, with no motor rule of its own', () => {
    const [, governs] = ACTS.find(([n]) => n === OPERATOR_REGULATION)!
    expect(governs).toMatch(/^Proof of competency \(such as the PCOC\) and age and horsepower limits for operators/)
    for (const power of [0, 2, 15]) {
      const op = resultFor(full({ power }))!.operator
      expect(op).toContain('Proof of competency (such as the PCOC) and age and horsepower limits for operators')
      expect(op).toContain(OPERATOR_REGULATION)
      expect(op).not.toMatch(/motor/)
    }
  })

  it('Back and Change forget that answer and the ones after it', () => {
    const a = full({ power: 12, from2027: true })
    const b = clearFrom(a, 'power')
    expect(b.type).toBe('power')
    expect(b.length).toBe(5)
    expect(b.power).toBeUndefined()
    expect(b.registered).toBeUndefined()
    expect(b.big).toBeUndefined()
  })

  it('parses typed numbers strictly', () => {
    expect(parseNumber(' 7.5 ')).toBe(7.5)
    expect(parseNumber('')).toBeNull()
    expect(parseNumber('-3')).toBeNull()
    expect(parseNumber('1e3')).toBeNull()
    expect(parseNumber('7,5')).toBeNull()
  })
})

describe('act matcher data (#421)', () => {
  it('has every act of the lesson list, once, plus the navigation regulations', () => {
    expect(PAIRS.length).toBe(ACTS.length + 1)
    expect(new Set(PAIRS.map(p => p.name)).size).toBe(PAIRS.length)
    expect(new Set(PAIRS.map(p => p.governs)).size).toBe(PAIRS.length)
  })
  it('matches only a name with its own description', () => {
    for (const p of PAIRS) {
      expect(isMatch(p.name, p.governs)).toBe(true)
      expect(isMatch(PAIRS.find(q => q !== p)!.name, p.governs)).toBe(false)
    }
  })
})
