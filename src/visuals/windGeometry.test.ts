import { describe, expect, it } from 'vitest'
import { CIRCLE_BOATS, CLOSEST, STRIP, leewayAngle, leewayOffset, polar, sailAngle, sceneGeometry, turn, windName, windRelation } from './windGeometry'
import { pointOfSail, tackOf } from './sailing'

describe('sailing circle figure (Section I Part E)', () => {
  it('has five points on each tack plus one boat in irons', () => {
    expect(CIRCLE_BOATS).toHaveLength(11)
    expect(CIRCLE_BOATS.filter(b => b.tack === 'port')).toHaveLength(5)
    expect(CIRCLE_BOATS.filter(b => b.tack === 'starboard')).toHaveLength(5)
  })

  it('every boat is drawn on the point and tack it is labelled with', () => {
    for (const b of CIRCLE_BOATS) {
      expect(pointOfSail(b.heading)).toBe(b.point)
      expect(tackOf(b.heading)).toBe(b.tack)
    }
  })

  it('port tack boats sit on the right of the circle, starboard on the left', () => {
    for (const b of CIRCLE_BOATS) {
      const x = polar(b.at, 100).x
      if (b.tack === 'port') expect(x).toBeGreaterThan(0)
      if (b.tack === 'starboard') expect(x).toBeLessThan(0)
    }
  })

  it('neighbouring boats are spread far enough apart not to overlap', () => {
    const spots = CIRCLE_BOATS.map(b => polar(b.at, 118))
    spots.forEach((a, i) => spots.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(40)))
  })
})

describe('head to wind to a run strip', () => {
  it('eases the sails point by point as the boat bears away', () => {
    const angles = STRIP.map(s => sailAngle(s.heading))
    expect(angles[0]).toBe(0)
    for (let i = 1; i < angles.length; i++) expect(angles[i]).toBeGreaterThan(angles[i - 1])
    expect(STRIP[STRIP.length - 1].wingOnWing).toBe(true)
  })
})

describe('windward / leeway scene (Section I Part D)', () => {
  it('draws the course over ground downwind (south) of the heading', () => {
    const g = sceneGeometry()
    expect(g.cogEnd.y).toBeGreaterThan(g.headingEnd.y)
    expect(g.windwardSide.y).toBeLessThan(g.leewardSide.y)
  })

  it('a slower boat makes more leeway', () => {
    expect(leewayAngle(2)).toBeGreaterThan(leewayAngle(4))
    expect(leewayAngle(4)).toBeGreaterThan(leewayAngle(7))
  })
})

describe('rotate-the-wind explorer geometry (Section I Part D)', () => {
  it('names the wind for where it blows from', () => {
    expect(windName(0).adj).toBe('northerly')
    expect(windName(315)).toEqual({ short: 'NW', word: 'northwest', adj: 'north-westerly' })
    expect(windName(180).word).toBe('south')
  })

  it('finds the windward and leeward sides for any wind', () => {
    expect(windRelation(90, 0)).toMatchObject({ windward: 'port', leeward: 'starboard', tack: 'port', point: 'Beam reach' })
    expect(windRelation(90, 180)).toMatchObject({ windward: 'starboard', leeward: 'port', tack: 'starboard' })
    expect(windRelation(200, 200)).toMatchObject({ windward: null, point: 'In irons (no-go zone)' })
    expect(windRelation(180, 0).runTack).toBe('port')
  })

  it('heading up stops at close-hauled, bearing away at a dead run', () => {
    let h = 90
    for (let i = 0; i < 10; i++) h = turn(h, 0, 'up')
    expect(windRelation(h, 0).angle).toBe(CLOSEST)
    expect(windRelation(h, 0).point).toBe('Close-hauled')
    for (let i = 0; i < 20; i++) h = turn(h, 0, 'away')
    expect(windRelation(h, 0).angle).toBe(180)
    expect(turn(h, 0, 'away')).toBe(h)
  })

  it('turns towards or away from a wind from any direction, on either tack', () => {
    for (const w of [0, 70, 200, 315])
      for (const a of [75, 120])
        for (const side of [1, -1]) {
          const h = w + side * a
          expect(windRelation(turn(h, w, 'up'), w).angle).toBe(a - 15)
          expect(windRelation(turn(h, w, 'away'), w).angle).toBe(a + 15)
        }
  })

  it('sets the course over ground to leeward, more at low speed, none head to wind', () => {
    expect(leewayOffset(90, 0, 4)).toBeGreaterThan(0) // port tack heading east: slides south (clockwise)
    expect(leewayOffset(270, 0, 4)).toBeLessThan(0)
    expect(Math.abs(leewayOffset(90, 0, 2))).toBeGreaterThan(Math.abs(leewayOffset(90, 0, 6)))
    expect(leewayOffset(10, 0, 4)).toBe(0)
  })
})
