import { describe, expect, it } from 'vitest'
import { GYBE_AFTER, GYBE_AT, fixTiller, gybes, leeAngle, leeZone, turn } from './byTheLee'
import { tackOf } from './sailing'

describe('sailing by the lee', () => {
  it('boom to starboard: wind over the port quarter is safe, over the starboard quarter is by the lee', () => {
    expect(tackOf(165)).toBe('port') // wind over port, boom to starboard: a normal run
    expect(leeZone(leeAngle(165, 1))).toBe('safe')
    expect(leeZone(leeAngle(180, 1))).toBe('dead')
    expect(leeZone(leeAngle(195, 1))).toBe('bylee')
  })

  it('mirrors for a boom out to port', () => {
    expect(leeZone(leeAngle(195, -1))).toBe('safe')
    expect(leeZone(leeAngle(165, -1))).toBe('bylee')
    expect(leeAngle(190, -1)).toBeCloseTo(-leeAngle(190, 1))
  })

  it('gybes when the wind gets well behind the main, or stays by the lee too long', () => {
    expect(gybes(GYBE_AT, 0)).toBe(true)
    expect(gybes(10, GYBE_AFTER)).toBe(true)
    expect(gybes(10, 0.5)).toBe(false)
    expect(gybes(-20, 99)).toBe(false)
  })

  it('moving the tiller towards the boom brings the wind back to the side opposite the boom', () => {
    for (const side of [1, -1] as const) {
      const byLee = side === 1 ? 192 : 168
      expect(leeZone(leeAngle(byLee, side))).toBe('bylee')
      const after = byLee + turn(fixTiller(side)) * 1
      expect(leeAngle(after, side)).toBeLessThan(leeAngle(byLee, side))
      expect(leeZone(leeAngle(after, side))).toBe('safe')
    }
  })
})
