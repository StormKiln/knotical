import { describe, expect, it } from 'vitest'
import { ADVICE, idealSheet, telltales } from './telltales'

describe('jib telltales', () => {
  it('streams both when the sheet suits the course', () => {
    for (const twa of [45, 60, 90, 120, 150]) expect(telltales(twa, idealSheet(twa))).toBe('both')
  })

  it('heading up (pinching) without trimming lifts the windward telltale', () => {
    const sheet = idealSheet(60)
    expect(telltales(45, sheet)).toBe('windward')
  })

  it('bearing away without easing stalls the leeward telltale', () => {
    const sheet = idealSheet(60)
    expect(telltales(90, sheet)).toBe('leeward')
  })

  it('easing too far lifts the windward one; trimming too hard stalls the leeward one', () => {
    expect(telltales(90, idealSheet(90) + 12)).toBe('windward')
    expect(telltales(90, idealSheet(90) - 12)).toBe('leeward')
  })

  it('in the no-go zone the sail luffs whatever the trim', () => {
    expect(telltales(30, 5)).toBe('irons')
  })

  it('a reach wants the sheet further out than close-hauled', () => {
    expect(idealSheet(90)).toBeGreaterThan(idealSheet(45))
    expect(idealSheet(135)).toBeGreaterThan(idealSheet(90))
  })

  it('gives the standard advice', () => {
    expect(ADVICE.windward).toMatch(/trim in, or bear away/i)
    expect(ADVICE.leeward).toMatch(/ease the sheet, or head up/i)
  })
})
