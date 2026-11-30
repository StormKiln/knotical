import { describe, expect, it } from 'vitest'
import { CAPSIZE_STEPS, EMPTY_PLAN, FLOAT_FIELDS, NOT_FILLED, buildFloatPlan, floatPlanText } from './capsize'

describe('capsize steps (#418)', () => {
  it('follow the lesson’s order, with counting heads first and signalling last', () => {
    expect(CAPSIZE_STEPS.map(s => s.id)).toEqual(['count', 'stay', 'climb', 'pfd', 'signal'])
  })

  it('only ever moves people up onto the hull, and never takes a PFD or the signal away', () => {
    const rank = { water: 0, beside: 1, hull: 2 }
    for (let i = 1; i < CAPSIZE_STEPS.length; i++) {
      expect(rank[CAPSIZE_STEPS[i].where]).toBeGreaterThanOrEqual(rank[CAPSIZE_STEPS[i - 1].where])
      if (CAPSIZE_STEPS[i - 1].pfd) expect(CAPSIZE_STEPS[i].pfd).toBe(true)
      if (CAPSIZE_STEPS[i - 1].signal) expect(CAPSIZE_STEPS[i].signal).toBe(true)
    }
  })
})

describe('float plan (#418)', () => {
  it('has the lesson’s eight items', () => {
    expect(FLOAT_FIELDS).toHaveLength(8)
    expect(new Set(FLOAT_FIELDS.map(f => f.id)).size).toBe(8)
  })

  it('flags blank and whitespace-only fields instead of dropping them', () => {
    const plan = buildFloatPlan({ ...EMPTY_PLAN, skipper: '  Sam Sample, 555-0100 ', people: '   ' })
    expect(plan.lines).toHaveLength(8)
    expect(plan.lines[0]).toMatchObject({ value: 'Sam Sample, 555-0100', filled: true })
    expect(plan.lines[2]).toMatchObject({ value: NOT_FILLED, filled: false })
    expect(plan.missing).toHaveLength(7)
    expect(plan.missing).not.toContain(FLOAT_FIELDS[0].label)
  })

  it('has nothing missing when everything is filled', () => {
    const all = Object.fromEntries(FLOAT_FIELDS.map(f => [f.id, 'x'])) as typeof EMPTY_PLAN
    expect(buildFloatPlan(all).missing).toEqual([])
  })

  it('writes plain text with who holds it and the closing reminder', () => {
    const t = floatPlanText(buildFloatPlan({ ...EMPTY_PLAN, boat: 'Knotty Buoy' }, ' the marina office '))
    expect(t).toContain('Left with: the marina office')
    expect(t).toContain('Boat name, licence number, type, size and colours: Knotty Buoy')
    expect(t).toContain('Close the plan when you get back.')
    expect(floatPlanText(buildFloatPlan(EMPTY_PLAN))).toContain('Left with: (a friend')
  })
})
