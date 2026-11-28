import { describe, expect, it } from 'vitest'
import { SHORE_KMH, SHORE_M, SHORE_RULE_WATERS, WATERS, shoreLegal } from './speedRule'
import { RUN_SECONDS, resultClock, simulate, speedAt } from './SpeedZone'
import { SPEED_TERMS, ACTS } from '../content/terms'

/** The VORR shoreline rule (SOR/2008-120 s. 2(7)–(9)), as taught in the regs `speed` lesson (#197). */
describe('shoreline speed rule', () => {
  it('pins the VORR figures', () => {
    expect(SHORE_KMH).toBe(10)
    expect(SHORE_M).toBe(30)
    expect(SHORE_RULE_WATERS.join(' ')).toMatch(/Ontario, Manitoba, Saskatchewan and Alberta/)
    expect(SHORE_RULE_WATERS.join(' ')).toMatch(/British Columbia and Nova Scotia/)
    expect(SHORE_RULE_WATERS.join(' ')).not.toMatch(/Quebec/)
    const terms = Object.fromEntries(SPEED_TERMS)
    expect(terms['Shoreline speed limit']).toMatch(/10 km\/h within 30 m/)
    expect(terms['Exceptions to the shoreline limit']).toMatch(/under 100 m wide, canals and buoyed channels/)
    expect(Object.fromEntries(ACTS)['Vessel Operation Restriction Regulations']).toMatch(/Boating Restriction Regulations in 2008/)
  })
  it('applies on a lake and not in the exempt waters', () => {
    expect(WATERS.lake.applies).toBe(true)
    for (const w of ['canal', 'river', 'channel', 'ski'] as const) expect(WATERS[w].applies, w).toBe(false)
    expect(shoreLegal('lake', 20, 15)).toBe(false)
    expect(shoreLegal('lake', 30, 11)).toBe(false)
    expect(shoreLegal('lake', 20, 10)).toBe(true)
    expect(shoreLegal('lake', 45, 25)).toBe(true)
    expect(shoreLegal('canal', 10, 25)).toBe(true)
  })
})

describe('speed zone run', () => {
  it('slows to the limit before the band, and keeps the big wake off the paddler and dock', () => {
    const slow = simulate(true, RUN_SECONDS)
    expect(slow.done).toBe(true)
    expect(resultClock(true)).toBeLessThanOrEqual(RUN_SECONDS)
    expect(resultClock(false)).toBeLessThanOrEqual(RUN_SECONDS)
    expect(slow.t).toBe(1)
    expect(slow.hitPaddler || slow.hitDock).toBe(false)
    expect(speedAt(0.99, true)).toBe(SHORE_KMH)
  })
  it('at 25 km/h all the way in, the wake reaches them', () => {
    const fast = simulate(false, RUN_SECONDS)
    expect(fast.hitPaddler || fast.hitDock).toBe(true)
  })
})
