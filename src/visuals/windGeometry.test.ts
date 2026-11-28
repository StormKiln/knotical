import { describe, expect, it } from 'vitest'
import { CIRCLE_BOATS, STRIP, leewayAngle, polar, sailAngle, sceneGeometry } from './windGeometry'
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
