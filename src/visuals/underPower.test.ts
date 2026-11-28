import { describe, expect, it } from 'vitest'
import { hits, hullWorld, propWalk, run, rudderTurn, type BoatState, type Controls } from './underPower'

const still: BoatState = { x: 0, y: 0, h: 0, u: 0, r: 0 }
const c = (gear: Controls['gear'], tiller = 0, prop: Controls['prop'] = 'rh'): Controls => ({ gear, tiller, prop })

describe('under power model', () => {
  it('right-hand prop: in reverse the stern walks to port (bow swings to starboard)', () => {
    const s = run(still, c(-1), 2)
    expect(s.u).toBeLessThan(0)
    expect(s.y).toBeGreaterThan(0) // moving astern, towards the bottom of the drawing
    expect(s.h).toBeGreaterThan(3)
  })

  it('left-hand prop: in reverse the stern walks to starboard', () => {
    expect(run(still, c(-1, 0, 'lh'), 2).h).toBeLessThan(-3)
  })

  it('no prop walk in neutral or forward', () => {
    expect(propWalk(-10, c(0))).toBe(0)
    expect(propWalk(10, c(1))).toBe(0)
  })

  it('no way on, no steering: in neutral at rest the tiller does nothing', () => {
    const s = run(still, c(0, 1), 3)
    expect(s.h).toBeCloseTo(0, 6)
    expect(rudderTurn(0, c(0, 1))).toBeCloseTo(0, 9)
  })

  it('going ahead, tiller to starboard turns the bow to port', () => {
    expect(run(still, c(1, 1), 2).h).toBeLessThan(-10)
    expect(run(still, c(1, -1), 2).h).toBeGreaterThan(10)
  })

  it('in forward gear the prop wash over the rudder steers before the boat has way on', () => {
    expect(Math.abs(rudderTurn(0, c(1, 1)))).toBeGreaterThan(10)
    expect(Math.abs(rudderTurn(0, c(-1, 1)))).toBeCloseTo(0, 9)
  })

  it('going astern the stern goes the way the blade points: tiller to starboard sends the stern to port', () => {
    // left-hand prop so prop walk works against the rudder; with sternway the rudder wins
    const moving = { ...still, u: -24 }
    const s = run(moving, c(-1, 1, 'lh'), 3)
    expect(s.h).toBeGreaterThan(0)
  })

  it('before sternway builds, the rudder cannot stop the prop walk', () => {
    // right-hand prop walks the stern to port; tiller hard to port asks for stern to starboard
    expect(run(still, c(-1, -1), 1).h).toBeGreaterThan(0)
  })

  it('places the hull and detects a dock', () => {
    const pts = hullWorld({ x: 100, y: 100, h: 90, u: 0, r: 0 })
    // heading east: the bow is 45 px to the right
    expect(pts[0][0]).toBeCloseTo(145, 6)
    expect(pts[0][1]).toBeCloseTo(100, 6)
    expect(hits(pts, [{ x: 140, y: 90, w: 20, h: 20 }])).toBe(true)
    expect(hits(pts, [{ x: 200, y: 90, w: 20, h: 20 }])).toBe(false)
  })
})
