import { describe, expect, it } from 'vitest'
import { CENTRE, ISLAND_CENTRE, QUIZ_BOAT, SHORES, bearingOf, compass, downwind, driftHit, inWater, norm, onshore, shoreKind, sideFor, upwindHit, type Pt } from './leeShore'

/** Smallest angle between two bearings, 0–180. */
const diff = (a: number, b: number) => {
  const d = norm(a - b)
  return d > 180 ? 360 - d : d
}

/** A straight shore whose water side faces `facing` (bearing of the normal from land into water). */
const straight = (facing: number) => ({ n: { x: Math.sin((facing * Math.PI) / 180), y: -Math.cos((facing * Math.PI) / 180) } })

const BOATS: Pt[] = [CENTRE, QUIZ_BOAT, { x: 140, y: 200 }, { x: 480, y: 300 }, { x: 330, y: 90 }, { x: 430, y: 210 }, { x: 250, y: 360 }]

describe('lee shore geometry', () => {
  it('the test boats are all afloat', () => {
    for (const b of BOATS) expect(inWater(b), JSON.stringify(b)).toBe(true)
  })

  it('a straight shore is a lee shore when the wind blows onto it, a weather shore when it blows off it, for any wind', () => {
    for (let facing = 0; facing < 360; facing += 15) {
      for (let w = 0; w < 360; w++) {
        // the wind comes FROM the water side (within 74° of the way the shore faces): it blows onto the land
        const fromWater = diff(w, facing)
        const kind = shoreKind(straight(facing), w)
        if (fromWater < 74) expect(kind, `shore facing ${facing}, wind from ${w}`).toBe('lee')
        else if (fromWater > 106) expect(kind, `shore facing ${facing}, wind from ${w}`).toBe('weather')
        else if (fromWater > 76 && fromWater < 104) expect(kind).toBe('along')
      }
    }
  })

  it('an east-facing shore: east wind makes it a lee shore, west wind a weather shore', () => {
    expect(shoreKind(straight(90), 90)).toBe('lee')
    expect(shoreKind(straight(90), 270)).toBe('weather')
    expect(shoreKind(straight(90), 0)).toBe('along')
  })

  it('turning the wind round 180° swaps every lee shore for a weather shore', () => {
    for (let w = 0; w < 360; w += 5) {
      for (const s of SHORES) {
        const a = shoreKind(s, w)
        const b = shoreKind(s, w + 180)
        if (a === 'lee') expect(b).toBe('weather')
        if (a === 'weather') expect(b).toBe('lee')
        if (a === 'along') expect(b).toBe('along')
      }
    }
  })

  it('every shore normal points into the water', () => {
    for (const s of SHORES) {
      const mid = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 }
      expect(inWater({ x: mid.x + s.n.x * 3, y: mid.y + s.n.y * 3 })).toBe(true)
      expect(inWater({ x: mid.x - s.n.x * 3, y: mid.y - s.n.y * 3 })).toBe(false)
    }
  })

  it('a drifting boat always goes straight downwind and fetches up on a shore the wind is blowing onto', () => {
    for (const b of BOATS) {
      for (let w = 0; w < 360; w++) {
        const hit = driftHit(b, w)!
        expect(hit, `boat ${JSON.stringify(b)} wind ${w}`).toBeTruthy()
        expect(diff(bearingOf({ x: hit.point.x - b.x, y: hit.point.y - b.y }), downwind(w))).toBeLessThan(0.01)
        expect(onshore(hit.shore, w)).toBeLessThan(0)
        expect(shoreKind(hit.shore, w)).not.toBe('weather')
        // nothing but water between the boat and the shore
        for (let f = 0.02; f < 0.98; f += 0.04) expect(inWater({ x: b.x + (hit.point.x - b.x) * f, y: b.y + (hit.point.y - b.y) * f })).toBe(true)
      }
    }
  })

  it('the shore straight upwind is one the wind blows off: a weather shore, never a lee shore', () => {
    for (const b of BOATS) {
      for (let w = 0; w < 360; w++) {
        const hit = upwindHit(b, w)!
        expect(onshore(hit.shore, w)).toBeGreaterThan(0)
        expect(shoreKind(hit.shore, w)).not.toBe('lee')
      }
    }
  })

  it('an island downwind is a lee shore too', () => {
    const b = { x: ISLAND_CENTRE.x - 110, y: ISLAND_CENTRE.y }
    const hit = driftHit(b, 270)!
    expect(hit.shore.side).toBe('island')
    expect(shoreKind(hit.shore, 270)).toBe('lee')
  })

  it('quiz pictures: from the quiz boat, a near-cardinal wind drives you onto the opposite side', () => {
    for (const card of [0, 90, 180, 270]) {
      for (let j = -15; j <= 15; j++) {
        const w = norm(card + j)
        expect(driftHit(QUIZ_BOAT, w)!.shore.side, `wind from ${w}`).toBe(sideFor(downwind(w)))
        expect(upwindHit(QUIZ_BOAT, w)!.shore.side, `wind from ${w}`).toBe(sideFor(w))
      }
    }
  })

  it('names compass points', () => {
    expect([0, 44, 46, 90, 135, 180, 225, 270, 315, 359].map(compass)).toEqual(['N', 'NE', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'N'])
  })
})
