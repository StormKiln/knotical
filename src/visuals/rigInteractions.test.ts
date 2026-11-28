import { describe, expect, it } from 'vitest'
import { boomState, boomWords, mastBow, shroudSag, swingEnd, tensionWords, threadGap } from './rigInteractions'

describe('turnbuckle', () => {
  it('straightens the mast and tautens the shrouds as tension rises', () => {
    expect(mastBow(0)).toBeGreaterThan(mastBow(0.5))
    expect(mastBow(1)).toBe(0)
    expect(shroudSag(1)).toBe(0)
    expect(threadGap(1)).toBe(0)
    expect(threadGap(0)).toBeGreaterThan(0)
    expect(tensionWords(0)).toMatch(/Slack/)
    expect(tensionWords(1)).toMatch(/Tight/)
  })
})

describe('gooseneck', () => {
  it('swings the boom end to either side of the centreline', () => {
    expect(swingEnd(0, 200)).toEqual({ x: 200, y: 0 })
    expect(swingEnd(30, 200).y).toBeGreaterThan(0)
    expect(swingEnd(-30, 200).y).toBeLessThan(0)
  })
})

describe('vang and topping lift', () => {
  it('has the vang pull the boom down and close the leech', () => {
    const off = boomState(true, 0, false)
    const on = boomState(true, 1, false)
    expect(on.deg).toBeLessThan(off.deg)
    expect(on.twist).toBeLessThan(off.twist)
    expect(on.vangTaut).toBe(true)
    expect(off.liftTaut).toBe(false)
  })
  it('has the topping lift hold the boom up when the main is down', () => {
    expect(boomState(false, 0, true).deg).toBeGreaterThan(boomState(false, 0, false).deg)
    expect(boomState(false, 0, true).liftTaut).toBe(true)
    expect(boomWords(false, 0, false)).toMatch(/drops/)
  })
})
