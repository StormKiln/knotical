import { describe, expect, it } from 'vitest'
import { findCrossings, sampleStrand } from './knotRope'
import { KNOT_DRAWINGS } from './knotShapes'
import { CLEAT_DECK, cutPath, knotModel, minClearance, mirrorShape, segmentsBefore, solveDepth } from './knot3d'

const shapes = Object.entries(KNOT_DRAWINGS).flatMap(([id, d]) => [
  [`${id} loose`, d.shapes.loose],
  ...(d.shapes.tight !== d.shapes.loose ? [[`${id} tight`, d.shapes.tight] as const] : []),
]) as [string, (typeof KNOT_DRAWINGS)['bowline']['shapes']['loose']][]

describe('3D knot depth', () => {
  it.each(shapes)('%s: at every crossing, the part on top in the drawing is in front by a rope’s thickness', (_, shape) => {
    for (const mirror of [false, true]) {
      const s = mirror ? mirrorShape(shape) : shape
      const { samples, Z } = solveDepth(s)
      const cs = findCrossings(samples)
      expect(cs.length).toBeGreaterThan(0)
      for (const c of cs) {
        const zo = Z[c.over.strand][c.over.i]
        const zu = Z[c.under.strand][c.under.i]
        const need = (s.strands[c.over.strand].w + s.strands[c.under.strand].w) / 2
        expect(zo - zu, `${_} at ${c.x.toFixed(0)},${c.y.toFixed(0)}`).toBeGreaterThan(need * 0.9)
      }
    }
  })

  it.each(shapes)('%s: no part of the rope passes through another', (_, shape) => {
    const m = knotModel(shape)
    const c = minClearance(m)
    expect(c.gap, `${_} at ${c.where.map(v => v.toFixed(0)).join(',')}`).toBeGreaterThan(-0.6)
  })

  it.each(shapes.filter(([, s]) => s.prop))('%s: the rope stays out of the post or cleat', (_, shape) => {
    const m = knotModel(shape)
    const p = m.prop!
    for (const rope of m.ropes)
      for (const q of rope.pts) {
        if (p.kind === 'post') {
          if (q.y > p.top) continue
          expect(Math.hypot(q.x - p.x, q.z), _).toBeGreaterThanOrEqual(p.r + rope.r)
        } else {
          expect(q.z, `${_}: above the deck`).toBeGreaterThanOrEqual(CLEAT_DECK + rope.r)
        }
      }
  })

  it('parts behind the post in the drawing go behind it in 3D, and parts in front go in front', () => {
    const shape = KNOT_DRAWINGS.clove.shapes.loose
    const m = knotModel(shape)
    const S = sampleStrand(shape.strands[0].pts)
    const post = m.prop!
    if (post.kind !== 'post') throw new Error('post expected')
    m.ropes[0].pts.forEach((q, i) => {
      if (Math.abs(q.x - post.x) < post.r / 2 && q.y < post.top && Math.abs(S[i].z) > 0.3) expect(Math.sign(q.z), `at t=${q.t.toFixed(2)}`).toBe(Math.sign(S[i].z))
    })
  })

  it('mirroring flips left and right and keeps the depth', () => {
    const shape = KNOT_DRAWINGS.bowline.shapes.loose
    const a = knotModel(shape)
    const b = knotModel(shape, true)
    a.ropes[0].pts.forEach((p, i) => {
      const q = b.ropes[0].pts[i]
      expect(q.x).toBeCloseTo(-p.x, 6)
      expect(q.y).toBeCloseTo(p.y, 6)
      expect(q.z).toBeCloseTo(p.z, 6)
    })
  })
})

describe('cutPath and segmentsBefore', () => {
  const pts = knotModel(KNOT_DRAWINGS.bowline.shapes.loose).ropes[0].pts
  it('ends exactly at the cut and counts the whole segments before it', () => {
    const out = cutPath(pts, 3.5)
    expect(out[out.length - 1].t).toBe(3.5)
    expect(pts[segmentsBefore(pts, 3.5)].t).toBeLessThanOrEqual(3.5)
    expect(pts[segmentsBefore(pts, 3.5) + 1].t).toBeGreaterThan(3.5)
    expect(segmentsBefore(pts, 1e9)).toBe(pts.length - 1)
  })
  it('returns the whole path past the end, and a point before the start', () => {
    expect(cutPath(pts, 1e9)).toBe(pts)
    const start = cutPath(pts, -1)
    expect(start[start.length - 1]).toMatchObject({ x: pts[0].x, y: pts[0].y, t: 0 })
  })
})
