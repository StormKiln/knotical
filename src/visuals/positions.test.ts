import { describe, expect, it } from 'vitest'
import { ANSWERS, bowTurns, classify, matches, positionName, sideSeen, spotFor } from './positions'
import { rudderTurn } from './underPower'

describe('positions around the boat (#102)', () => {
  it('names spots in the water and on board', () => {
    expect(classify(0, -160)).toEqual({ where: 'ahead' })
    expect(classify(0, 160)).toEqual({ where: 'astern' })
    expect(classify(-130, 0)).toEqual({ where: 'abeam', side: 'port' })
    expect(classify(130, 5)).toEqual({ where: 'abeam', side: 'starboard' })
    expect(classify(0, -60)?.where).toBe('forward')
    expect(classify(0, 0)?.where).toBe('amidships')
    expect(classify(0, 60)?.where).toBe('aft')
    expect(classify(14, 0)).toEqual({ where: 'amidships', side: 'starboard' })
  })
  it('gives no single name off the bow or the quarter', () => {
    expect(classify(110, -110)).toBeNull()
    expect(classify(-110, 110)).toBeNull()
  })
  it('a drawn spot for every answer is where it says, however it is jittered', () => {
    for (const a of ANSWERS) for (let i = 0; i < 200; i++) {
      const s = spotFor(a, () => Math.random() * 2 - 1)
      expect(matches(classify(s.x, s.y), a), positionName(a)).toBe(true)
    }
  })
  it('never accepts the in-the-water name for an on-board spot, or the other way round', () => {
    expect(matches(classify(0, -60), { where: 'ahead' })).toBe(false)
    expect(matches(classify(0, -160), { where: 'forward' })).toBe(false)
    expect(matches(classify(0, 60), { where: 'astern' })).toBe(false)
  })
})

describe('tiller and wheel (#102)', () => {
  it('shares the rudder rule with the under-power sandbox', () => {
    // tiller to starboard: the sandbox turns the bow anticlockwise (to port) going ahead
    expect(rudderTurn(36, { gear: 0, tiller: 1, prop: 'rh' })).toBeLessThan(0)
    expect(bowTurns('tiller', 1)).toBe('port')
    expect(bowTurns('tiller', -0.5)).toBe('starboard')
  })
  it('a wheel turns the bow the way you turn it', () => {
    expect(bowTurns('wheel', 1)).toBe('starboard')
    expect(bowTurns('wheel', -1)).toBe('port')
    expect(bowTurns('wheel', 0)).toBeNull()
  })
})

describe('which side you see', () => {
  it('starboard from the right of its bow, port from the left, none dead ahead or astern', () => {
    expect(sideSeen(90)).toBe('starboard')
    expect(sideSeen(270)).toBe('port')
    expect(sideSeen(0)).toBeNull()
    expect(sideSeen(180)).toBeNull()
  })
})
