import { describe, expect, it } from 'vitest'
import { BANDS, NO_GO, bandOf, norm, sailSet, tackOf, trim } from './sailing'
import { BOAT, GOOSENECK, JIB_TACK, MASTHEAD, MAX_HEEL, bellyDir, boomEnd, heelShare, hullArrays, jibClew, rigFor, sailArrays, windArrowAt, windFrom } from './sail3d'

const deg = (r: number) => (r * 180) / Math.PI
const every = Array.from({ length: 360 }, (_, h) => h)

describe('rigFor: the 3D boat trims from trim()', () => {
  it('swings the boom to trim()’s angle, to leeward, with the jib on the same side', () => {
    for (const h of every) {
      const t = trim(h)
      const r = rigFor(h)
      if (t.luffing) {
        expect(r.boom).toBe(0)
        expect(r.jib).toBe(0)
        continue
      }
      expect(Math.abs(deg(r.boom))).toBeCloseTo(t.angle, 6)
      expect(Math.sign(r.boom)).toBe(t.side)
      expect(Math.sign(r.jib)).toBe(t.side)
      // leeward: the side away from the wind
      const tack = tackOf(h)
      if (tack !== 'none') expect(r.side).toBe(tack === 'starboard' ? -1 : 1)
      // the boom end is out on that side of the boat
      expect(Math.sign(boomEnd(r.boom).x)).toBe(t.side)
      expect(Math.sign(jibClew(r.jib).x)).toBe(t.side)
    }
  })

  it('draws exactly what the 2D boat (TopBoat) draws: sailSet() of trim(), every heading, wing on wing or not', () => {
    for (const h of every)
      for (const w of [false, true]) {
        const t = trim(h)
        const r = rigFor(h, w)
        const set = sailSet(t, w)
        expect(deg(r.boom)).toBeCloseTo(t.luffing ? 0 : set.boom, 9)
        expect(deg(r.jib)).toBeCloseTo(t.luffing ? 0 : set.jib, 9)
        expect(r.side).toBe(t.side)
      }
  })

  it('sets the jib on the other side wing on wing', () => {
    const r = rigFor(180, true)
    expect(Math.sign(r.jib)).toBe(-r.side)
    expect(Math.sign(r.boom)).toBe(r.side)
  })

  it('luffs, centred and upright, exactly in the no-go zone', () => {
    for (const h of every) {
      const inIrons = bandOf(h).from === 0
      expect(rigFor(h).luffing).toBe(inIrons)
      if (inIrons) expect(Math.abs(rigFor(h).heel)).toBe(0)
    }
    expect(rigFor(norm(NO_GO)).luffing).toBe(false)
    expect(rigFor(norm(NO_GO - 1)).luffing).toBe(true)
  })
})

describe('heel (illustrative)', () => {
  const share = (name: string) => {
    const b = BANDS.find(x => x.name === name)!
    const hs = every.filter(h => bandOf(h).name === name)
    expect(hs.length).toBeGreaterThan(0)
    return { min: Math.min(...hs.map(heelShare)), max: Math.max(...hs.map(heelShare)), b }
  }

  it('heels to leeward, the boom’s side, never past the drawn maximum', () => {
    for (const h of every) {
      const r = rigFor(h)
      expect(Math.abs(r.heel)).toBeLessThanOrEqual(MAX_HEEL + 1e-9)
      if (Math.abs(r.heel) > 0) expect(Math.sign(r.heel)).toBe(r.side)
    }
  })

  it('leans most close-hauled and reaching, and little on a run', () => {
    const close = share('Close-hauled')
    const closeReach = share('Close reach')
    const beam = share('Beam reach')
    const run = share('Running')
    expect(close.min).toBeGreaterThan(0.9)
    expect(closeReach.min).toBeGreaterThan(0.9)
    expect(beam.min).toBeGreaterThan(0.6)
    expect(run.max).toBeLessThan(0.1)
    expect(run.max).toBeLessThan(share('Broad reach').max)
    // never leans more as she bears away from a close reach to a run
    for (let a = 60; a < 180; a++) expect(heelShare(a + 1)).toBeLessThanOrEqual(heelShare(a) + 1e-12)
  })
})

describe('geometry', () => {
  it('points the wind arrow where the wind comes from', () => {
    const ahead = windFrom(0)
    expect(ahead.z).toBeCloseTo(-1) // from dead ahead (the bow is −z)
    const s = windFrom(315) // starboard tack close-hauled: wind over the starboard side, forward
    expect(s.x).toBeGreaterThan(0)
    expect(s.z).toBeLessThan(0)
  })

  it('lays the wind arrow on the windward side, away from the boom, pointing the way the wind blows', () => {
    for (const h of every) {
      const a = windArrowAt(h)
      const f = windFrom(h)
      // its +z end, turned by the yaw, points downwind
      expect(Math.sin(a.yaw)).toBeCloseTo(-f.x, 9)
      expect(Math.cos(a.yaw)).toBeCloseTo(-f.z, 9)
      // abeam, on the side opposite the boom (when the boom is out), so the sails never hide it
      if (!trim(h).luffing) expect(Math.sign(a.x)).toBe(-trim(h).side)
      if (Math.abs(f.x) > 1e-6) expect(Math.sign(a.x)).toBe(Math.sign(f.x))
      // forward when the wind is ahead of the beam, aft when it is abaft it
      if (Math.abs(f.z) > 1e-6) expect(Math.sign(a.z)).toBe(Math.sign(f.z))
    }
  })

  it('bellies each sail downwind of itself', () => {
    for (const h of [45, 90, 132, 315, 270]) {
      const r = rigFor(h)
      const f = windFrom(h)
      const towards = { x: -f.x, y: 0, z: -f.z }
      const n = bellyDir({ tack: GOOSENECK, head: MASTHEAD, clew: boomEnd(r.boom) }, towards, r.side)
      expect(n.x * towards.x + n.z * towards.z).toBeGreaterThan(0)
      expect(Math.sign(n.x)).toBe(r.side)
    }
  })

  it('builds the sail grid between its corners and the hull within the boat’s size', () => {
    const c = { tack: JIB_TACK, head: MASTHEAD, clew: jibClew(0.5) }
    const s = sailArrays(c, { x: 1, y: 0, z: 0 }, 0.1, false)
    expect([s.positions[0], s.positions[1], s.positions[2]]).toEqual([c.tack.x, c.tack.y, c.tack.z].map(Math.fround))
    expect(Math.max(...s.indices)).toBeLessThan(s.positions.length / 3)
    const hull = hullArrays()
    const xs = hull.positions.filter((_, i) => i % 3 === 0)
    const zs = hull.positions.filter((_, i) => i % 3 === 2)
    expect(Math.max(...xs)).toBeLessThanOrEqual(BOAT.beam / 2 + 1e-6)
    expect(Math.min(...zs)).toBeCloseTo(-BOAT.length / 2)
    expect(Math.max(...hull.indices)).toBeLessThan(hull.positions.length / 3)
  })
})
