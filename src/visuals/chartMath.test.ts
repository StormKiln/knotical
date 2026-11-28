import { describe, expect, it } from 'vitest'
import { PRACTICE_CHART as F, fmtLat, fmtLon, latMinutePx, latToY, lonToX, measureOnLatScale, readOnLonScale, rhumbNm, xToLon, yToLat } from './chartMath'

const at = (lat: number, lon: number) => ({ x: lonToX(F, lon), y: latToY(F, lat) })
const min = (m: number) => m / 60

describe('practice chart geometry', () => {
  it('round-trips positions and pixels', () => {
    for (const lat of [F.south, 45.4, F.north]) expect(yToLat(F, latToY(F, lat))).toBeCloseTo(lat, 9)
    for (const lon of [F.west, 75.8, F.east]) expect(xToLon(F, lonToX(F, lon))).toBeCloseTo(lon, 9)
  })

  it('draws north up and east to the right', () => {
    expect(latToY(F, F.north)).toBeLessThan(latToY(F, F.south))
    expect(lonToX(F, F.east)).toBeGreaterThan(lonToX(F, F.west))
  })

  it('draws a minute of latitude taller than a minute of longitude (1 / cos latitude)', () => {
    const lat = 45 + 24 / 60
    expect(latMinutePx(F, lat) / F.k).toBeCloseTo(1 / Math.cos((lat * Math.PI) / 180), 6)
    expect(latMinutePx(F, lat) / F.k).toBeGreaterThan(1.4)
  })
})

describe('distance measured on the latitude scale', () => {
  it('one minute of latitude is one nautical mile', () => {
    const a = at(45 + 22 / 60, 75.8)
    const b = at(45 + 23 / 60, 75.8)
    expect(measureOnLatScale(F, a, b).nm).toBeCloseTo(1, 3)
  })

  it('one degree of latitude would be 60 nautical miles', () => {
    const big = { ...F, south: 45, north: 46 }
    const a = { x: lonToX(big, 75.8), y: latToY(big, 45) }
    const b = { x: lonToX(big, 75.8), y: latToY(big, 46) }
    expect(measureOnLatScale(big, a, b).nm).toBeCloseTo(60, 1)
  })

  it('matches the true rhumb-line distance for spans in any direction', () => {
    const cases: [number, number, number, number][] = [
      [45 + 21.2 / 60, 75 + 50.5 / 60, 45 + 25.8 / 60, 75 + 44.1 / 60],
      [45 + 26 / 60, 75 + 52 / 60, 45 + 26 / 60, 75 + 42 / 60], // due east
      [45 + 20.5 / 60, 75 + 47 / 60, 45 + 27.5 / 60, 75 + 47 / 60], // due north
      [45 + 24 / 60, 75 + 53 / 60, 45 + 21 / 60, 75 + 41 / 60],
    ]
    for (const [la1, lo1, la2, lo2] of cases) {
      const measured = measureOnLatScale(F, at(la1, lo1), at(la2, lo2)).nm
      const truth = rhumbNm(la1, lo1, la2, lo2)
      expect(Math.abs(measured - truth) / truth, `${la1},${lo1} → ${la2},${lo2}`).toBeLessThan(0.002)
    }
  })

  it('a due east–west span of 10′ of longitude is only about 7 nm at this latitude', () => {
    const a = at(45 + 24 / 60, 75 + 52 / 60)
    const b = at(45 + 24 / 60, 75 + 42 / 60)
    const nm = measureOnLatScale(F, a, b).nm
    expect(nm).toBeCloseTo(10 * Math.cos(((45 + 24 / 60) * Math.PI) / 180), 2)
    expect(nm).toBeGreaterThan(7)
    expect(nm).toBeLessThan(7.1)
  })

  it('the longitude scale gives the wrong answer: too big by 1 / cos latitude', () => {
    const a = at(45 + 21 / 60, 75 + 50 / 60)
    const b = at(45 + 25 / 60, 75 + 50 / 60) // 4 nm due north
    expect(measureOnLatScale(F, a, b).nm).toBeCloseTo(4, 3)
    const wrong = readOnLonScale(F, a, b)
    expect(wrong).toBeGreaterThan(5.6)
    expect(wrong / 4).toBeCloseTo(1 / Math.cos(((45 + 23 / 60) * Math.PI) / 180), 2)
  })

  it('places the dividers on the scale level with the middle of the span', () => {
    const a = at(45 + 21 / 60, 75 + 50 / 60)
    const b = at(45 + 27 / 60, 75 + 44 / 60)
    const m = measureOnLatScale(F, a, b)
    expect(m.lat).toBeCloseTo(yToLat(F, (a.y + b.y) / 2), 9)
    expect(m.bottom - m.top).toBeCloseTo(Math.hypot(b.x - a.x, b.y - a.y), 6)
  })
})

describe('a span too long to centre on the scale', () => {
  it('slides along the scale to fit, and still reads the right distance', () => {
    const a = at(45 + 20.6 / 60, 75 + 52 / 60)
    const b = at(45 + 21.4 / 60, 75 + 44 / 60)
    const m = measureOnLatScale(F, a, b)
    expect(m.bottom).toBeCloseTo(latToY(F, F.south), 6) // slid up to sit on the bottom of the scale
    expect(m.top).toBeGreaterThanOrEqual(latToY(F, F.north) - 1e-9)
    const truth = rhumbNm(45 + 20.6 / 60, 75 + 52 / 60, 45 + 21.4 / 60, 75 + 44 / 60)
    expect(Math.abs(m.nm - truth) / truth).toBeLessThan(0.005)
  })
})

describe('position format', () => {
  it('prints degrees and minutes to a tenth', () => {
    expect(fmtLat(45 + min(24.3))).toBe('45°24.3′N')
    expect(fmtLon(75 + min(47.06))).toBe('075°47.1′W')
    expect(fmtLat(45 + min(5))).toBe('45°05.0′N')
    expect(fmtLat(45 + min(59.97))).toBe('46°00.0′N')
  })
})
