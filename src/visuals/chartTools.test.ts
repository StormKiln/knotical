import { describe, expect, it } from 'vitest'
import { EDGES, HOME_VIEW, Z_MAX, bearingTrue, clampSpan, clampView, edgeThrough, fmtBearing, keepInView, layDividers, panBy, rulesOnLine, rulesThrough, snapRules, walkRules, zoomAbout, type Scales } from './chartTools'

const W = 600
const H = 400

describe('chart view', () => {
  it('zooms about a point, which stays put', () => {
    const p = { x: 150, y: 100 }
    const v = zoomAbout(HOME_VIEW, 2, p, W, H)
    expect(v.z).toBe(2)
    // the content under p before is still under p after
    expect(v.tx + v.z * 150).toBeCloseTo(150)
    expect(v.ty + v.z * 100).toBeCloseTo(100)
  })

  it('keeps the zoom between 1× and the maximum', () => {
    expect(zoomAbout(HOME_VIEW, 0.5, { x: 10, y: 10 }, W, H)).toEqual(HOME_VIEW)
    expect(zoomAbout(HOME_VIEW, 99, { x: 300, y: 200 }, W, H).z).toBe(Z_MAX)
  })

  it('never pans the drawing off the frame', () => {
    const v = zoomAbout(HOME_VIEW, 2, { x: 300, y: 200 }, W, H)
    expect(panBy(v, 5000, 5000, W, H)).toMatchObject({ tx: 0, ty: 0 })
    expect(panBy(v, -5000, -5000, W, H)).toMatchObject({ tx: W * (1 - 2), ty: H * (1 - 2) })
    expect(panBy(HOME_VIEW, 50, 50, W, H)).toEqual(HOME_VIEW)
    expect(clampView({ z: 2, tx: 10, ty: -1000 }, W, H)).toEqual({ z: 2, tx: 0, ty: -400 })
  })

  it('pans just enough to bring a point into view', () => {
    const v = { z: 2, tx: 0, ty: 0 } // showing the top-left quarter
    expect(keepInView(v, { x: 100, y: 100 }, W, H)).toBe(v)
    const moved = keepInView(v, { x: 500, y: 100 }, W, H)
    expect(moved.tx + moved.z * 500).toBeCloseTo(W - 40)
    expect(moved.ty).toBe(0)
  })
})

describe('dividers on the scales', () => {
  const s: Scales = { latLeftX: 60, latRightX: 560, lonY: 40, top: 44, bottom: 430, left: 68, right: 544 }

  it('lay on the nearer latitude scale when carried to the edge', () => {
    expect(layDividers({ x: 70, y: 200 }, 100, s)).toEqual({ on: 'lat', side: 'left', mid: 200 })
    expect(layDividers({ x: 550, y: 200 }, 100, s)).toEqual({ on: 'lat', side: 'right', mid: 200 })
  })

  it('slide along a scale only as far as it takes to stay on it', () => {
    expect(layDividers({ x: 60, y: 60 }, 100, s)).toEqual({ on: 'lat', side: 'left', mid: 94 })
    expect(clampSpan(500, 100, 44, 430)).toBe(380)
    expect(clampSpan(200, 1000, 44, 430)).toBe(237)
  })

  it('lay on the longitude scale along the top, and stay loose mid-chart', () => {
    expect(layDividers({ x: 300, y: 48 }, 100, s)).toEqual({ on: 'lon', mid: 300 })
    expect(layDividers({ x: 300, y: 250 }, 100, s)).toEqual({ on: 'free', c: { x: 300, y: 250 } })
  })
})

describe('parallel rules', () => {
  it('reads directions clockwise from north', () => {
    const o = { x: 0, y: 0 }
    expect(bearingTrue(o, { x: 0, y: -1 })).toBeCloseTo(0)
    expect(bearingTrue(o, { x: 1, y: 0 })).toBeCloseTo(90)
    expect(bearingTrue(o, { x: 0, y: 1 })).toBeCloseTo(180)
    expect(bearingTrue(o, { x: -1, y: -1 })).toBeCloseTo(315)
    expect(fmtBearing(7.2)).toBe('007°')
    expect(fmtBearing(359.7)).toBe('000°')
  })

  it('start with an edge along the course line', () => {
    const a = { x: 100, y: 300 }
    const b = { x: 300, y: 100 }
    const r = rulesOnLine(a, b)
    expect(r.angle).toBeCloseTo(45)
    expect(edgeThrough(r, a)).toBe(EDGES[3])
    expect(edgeThrough(r, b)).toBe(EDGES[3])
  })

  it('keep their direction while walked, and snap an edge onto the rose centre', () => {
    const r = rulesOnLine({ x: 100, y: 300 }, { x: 300, y: 100 })
    const rose = { x: 400, y: 300 }
    expect(edgeThrough(r, rose)).toBeNull()
    const near = rulesThrough(r, rose)
    expect(near.angle).toBe(r.angle)
    expect(edgeThrough(near, rose)).not.toBeNull()
    // a few units off, the snap pulls the edge exactly through
    const off = walkRules(near, 3, 2)
    expect(edgeThrough(off, rose)).toBeNull()
    expect(edgeThrough(snapRules(off, rose), rose, 1e-6)).not.toBeNull()
    // too far off to snap
    expect(snapRules(walkRules(near, 40, 40), rose)).toEqual(walkRules(near, 40, 40))
  })

  it('only count an edge that reaches the point, not one beyond the rules’ ends', () => {
    const r = { c: { x: 0, y: 0 }, angle: 0 }
    expect(edgeThrough(r, { x: EDGES[0], y: -100 })).toBe(EDGES[0])
    expect(edgeThrough(r, { x: EDGES[0], y: -400 })).toBeNull()
  })
})
