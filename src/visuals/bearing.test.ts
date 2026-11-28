import { describe, expect, it } from 'vitest'
import { NO_GO, twa } from './sailing'
import { BEARING_STEPS, bearingChange, bearingPreset, bearingSeries } from './bearing'

describe('steady bearing (Rule 7)', () => {
  it('collision course: the bearing stays within 1° while the range closes', () => {
    const { you, other } = bearingPreset('collision')
    const s = bearingSeries(you, other, BEARING_STEPS, 5)
    for (const x of s) expect(Math.abs(bearingChange(s[0].bearing, x.bearing))).toBeLessThan(1)
    for (let i = 1; i < s.length; i++) expect(s[i].range).toBeLessThan(s[i - 1].range)
    expect(s[s.length - 1].range).toBeLessThan(s[0].range / 3)
  })

  it('will pass clear: the bearing changes by more than 10°, drawing aft', () => {
    const { you, other } = bearingPreset('clear')
    const s = bearingSeries(you, other, BEARING_STEPS, 5)
    const change = bearingChange(s[0].bearing, s[s.length - 1].bearing)
    expect(Math.abs(change)).toBeGreaterThan(10)
    // the other boat is on the starboard bow and passes astern: its relative bearing grows (moves aft)
    expect(s[0].relative).toBeGreaterThan(0)
    expect(s[0].relative).toBeLessThan(90)
    expect(s[s.length - 1].relative).toBeGreaterThan(s[0].relative + 10)
  })

  it('both boats are sailing outside the no-go zone (wind from the top)', () => {
    for (const p of ['collision', 'clear'] as const) for (const m of Object.values(bearingPreset(p))) expect(twa(m.heading)).toBeGreaterThanOrEqual(NO_GO)
  })

  it('both presets start from the same picture', () => {
    const a = bearingPreset('collision')
    const b = bearingPreset('clear')
    expect(b.you).toEqual(a.you)
    expect([b.other.x, b.other.y, b.other.heading]).toEqual([a.other.x, a.other.y, a.other.heading])
  })
})
