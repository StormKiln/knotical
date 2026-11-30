import { findCrossings, sampleStrand, type Prop, type Sample, type Shape, type Strand, type Tone } from './knotRope'

/**
 * 3D rope paths for the knot viewer (#431), derived from the 2D drawings in knotShapes.ts so the 3D steps stay in
 * step with the drawn ones. The 2D drawing already says, at every crossing, which part is on top (its z); here that
 * becomes real depth. Each strand starts at a gentle depth from its z, then every crossing is pushed apart until the
 * part on top clears the part underneath by a rope's thickness, and no part may pass through the post or cleat (it
 * wraps round the front or back of it, the side its z says). Pure numbers, no three.js, so it is tested in node.
 *
 * Output coordinates are the 3D world's: x right, y up, z towards the viewer, in the drawings' viewBox units,
 * centred on the drawing's frame (its zoom centre, or the middle of the 320 × 220 picture).
 */

export interface P3 {
  x: number
  y: number
  z: number
  /** the 2D spline parameter (point index), so cuts from the steps apply unchanged */
  t: number
}

export interface Rope3D {
  pts: P3[]
  /** tube radius */
  r: number
  strand: Strand
}

export interface Frame {
  /** the 2D centre the world is centred on */
  cx: number
  cy: number
  /** visible width and height of the 2D frame, in viewBox units */
  w: number
  h: number
}

/** Where the post or cleat sits in the world, for drawing it. */
export type Prop3D =
  | { kind: 'post'; x: number; top: number; bottom: number; r: number }
  | { kind: 'cleat'; x: number; y: number; deck: number }

export interface Knot3DModel {
  ropes: Rope3D[]
  prop?: Prop3D
  frame: Frame
}

/** Gap kept between two parts of rope at a crossing, and between rope and post or cleat. */
export const GAP = 0.8
/** How deep a part sits before crossings are pushed apart: z × rope diameter × this. */
const BASE = 0.55
/** The cleat's horn axis sits at depth 0; the deck it is bolted to is this far behind. */
export const CLEAT_DECK = -27
export const CLEAT_HALF = 62

/** The cleat horn's radius along its length (from the 2D outline: thin waist, fat horns, pointed ends). */
export function hornRadius(dx: number): number {
  const a = Math.abs(dx)
  if (a >= CLEAT_HALF) return 0
  if (a <= 44) return 5 + 2 * (a / 44) ** 2
  return 7 * Math.sqrt(1 - ((a - 44) / (CLEAT_HALF - 44)) ** 2)
}

/** The same picture mirrored left to right: the knot as tied the other way round. */
export function mirrorShape(shape: Shape): Shape {
  const fx = (x: number) => 320 - x
  const prop: Prop | undefined = !shape.prop
    ? undefined
    : shape.prop.kind === 'post'
      ? { ...shape.prop, x: fx(shape.prop.x) }
      : shape.prop.kind === 'cleat'
        ? { ...shape.prop, cx: fx(shape.prop.cx) }
        : shape.prop
  return {
    strands: shape.strands.map(st => ({ ...st, pts: st.pts.map(([x, y, z]) => [fx(x), y, z] as const) })),
    prop,
    zoom: shape.zoom && { ...shape.zoom, cx: fx(shape.zoom.cx) },
  }
}

export function frameOf(shape: Shape): Frame {
  const k = shape.zoom?.k ?? 1
  return { cx: shape.zoom?.cx ?? 160, cy: shape.zoom?.cy ?? 110, w: 320 / k, h: 220 / k }
}

/** Push Z at a crossing: a smooth bump along the strand, centred on 2D arc length s0. */
function bump(Z: number[], S: Sample[], s0: number, d: number, sigma: number) {
  for (let i = 0; i < Z.length; i++) {
    const u = (S[i].s - s0) / sigma
    if (u * u < 9) Z[i] += d * Math.exp(-0.5 * u * u)
  }
}

function smooth(Z: number[]) {
  const c = Z.slice()
  for (let i = 1; i < Z.length - 1; i++) Z[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4
}

/**
 * Keep a part out of the post or cleat horn. Inside it, the part moves out radially (in the plane across the post or
 * horn) to sit on its surface, on the side its 2D z gives: in front for z ≥ 0, behind (or underneath) for z < 0.
 * Where the drawing has z = 0 at the edge, the part simply moves sideways onto the surface, so it wraps round
 * smoothly. `off` gets the sideways move (x for a post, y for a cleat).
 */
function keepOut(Z: number[], off: number[], S: Sample[], r: number, prop: Prop | undefined) {
  if (!prop) return
  for (let i = 0; i < Z.length; i++) {
    const p = S[i]
    off[i] = 0
    let d: number
    let R: number
    if (prop.kind === 'post') {
      if (p.y < prop.top - r) continue
      d = p.x - prop.x
      R = prop.w / 2 + r + GAP
    } else if (prop.kind === 'cleat') {
      const hr = hornRadius(p.x - prop.cx)
      if (hr <= 0) continue
      d = p.y - prop.cy
      R = hr + r + GAP
    } else continue
    if (Math.abs(d) >= R) continue
    if (p.z !== 0) Z[i] = (p.z < 0 ? -1 : 1) * Math.abs(Z[i])
    const len = Math.hypot(d, Z[i])
    if (len >= R) continue
    if (len < 1e-6) {
      Z[i] = (p.z < 0 ? -1 : 1) * R
      continue
    }
    off[i] = (d / len) * R - d
    Z[i] = (Z[i] / len) * R
  }
  if (prop.kind === 'cleat') for (let i = 0; i < Z.length; i++) Z[i] = Math.max(Z[i], CLEAT_DECK + r + GAP)
}

const zAt = (Z: number[], S: Sample[], i: number, t: number) => {
  const j = Math.min(i + 1, S.length - 1)
  const f = S[j].t > S[i].t ? (t - S[i].t) / (S[j].t - S[i].t) : 0
  return Z[i] + (Z[j] - Z[i]) * f
}

/**
 * Pairs of samples on different parts of the rope that overlap in the picture: [strand, sample, strand, sample, the
 * depth apart they need to clear each other]. The picture's x and y never change, so these are found once.
 */
function overlaps(samples: Sample[][], strands: readonly Strand[]): [number, number, number, number, number][] {
  const out: [number, number, number, number, number][] = []
  for (let a = 0; a < samples.length; a++)
    for (let b = a; b < samples.length; b++) {
      const R = (strands[a].w + strands[b].w) / 2 + GAP
      const A = samples[a]
      const B = samples[b]
      for (let i = 0; i < A.length; i++)
        for (let j = a === b ? i + 1 : 0; j < B.length; j++) {
          // along one strand, samples within a few diameters are just the rope bending
          if (a === b && B[j].s - A[i].s < Math.PI * R) continue
          const d = Math.hypot(A[i].x - B[j].x, A[i].y - B[j].y)
          if (d < R) out.push([a, i, b, j, Math.sqrt(R * R - d * d)])
        }
    }
  return out
}

/** Depth for every sample of every strand, with crossings clear and the prop kept out. */
export function solveDepth(shape: Shape): { samples: Sample[][]; Z: number[][]; off: number[][] } {
  const samples = shape.strands.map(st => sampleStrand(st.pts))
  const Z = samples.map((S, k) => S.map(p => p.z * shape.strands[k].w * BASE))
  const crossings = findCrossings(samples)
  const radius = (k: number) => shape.strands[k].w / 2
  const near = overlaps(samples, shape.strands)
  const off = samples.map(S => S.map(() => 0))
  for (let it = 0; it < 200; it++) {
    for (const c of crossings) {
      const o = c.over
      const u = c.under
      const need = radius(o.strand) + radius(u.strand) + GAP
      const have = zAt(Z[o.strand], samples[o.strand], o.i, o.t) - zAt(Z[u.strand], samples[u.strand], u.i, u.t)
      const d = need - have
      if (d <= 0) continue
      const so = samples[o.strand][o.i].s
      const su = samples[u.strand][u.i].s
      bump(Z[o.strand], samples[o.strand], so, d * 0.3, shape.strands[o.strand].w * 1.1)
      bump(Z[u.strand], samples[u.strand], su, -d * 0.3, shape.strands[u.strand].w * 1.1)
    }
    // anywhere else two parts overlap in the picture, the one on top moves forward and the other back
    for (const [a, i, b, j, need] of near) {
      const za = Z[a][i]
      const zb = Z[b][j]
      const gap = Math.abs(za - zb)
      if (gap >= need) continue
      // the drawing's order where it gives one, else whichever is in front already
      const dz = samples[a][i].z - samples[b][j].z
      const dir = Math.abs(dz) > 0.3 ? Math.sign(dz) : Math.sign(za - zb) || 1
      const d = ((need - gap) / 2) * 0.5 * dir
      Z[a][i] += d
      Z[b][j] -= d
    }
    Z.forEach(smooth)
    Z.forEach((z, k) => keepOut(z, off[k], samples[k], radius(k), shape.prop))
  }
  return { samples, Z, off }
}

/** The 3D model of one drawn shape (mirrored first if asked). */
export function knotModel(shape0: Shape, mirror = false): Knot3DModel {
  const shape = mirror ? mirrorShape(shape0) : shape0
  const frame = frameOf(shape)
  const { samples, Z, off } = solveDepth(shape)
  const side = shape.prop?.kind === 'post' ? 'x' : 'y'
  const X = (x: number) => x - frame.cx
  const Y = (y: number) => frame.cy - y
  const ropes = shape.strands.map((st, k) => ({
    strand: st,
    r: st.w / 2,
    pts: samples[k].map((p, i) => ({ x: X(p.x + (side === 'x' ? off[k][i] : 0)), y: Y(p.y + (side === 'y' ? off[k][i] : 0)), z: Z[k][i], t: p.t })),
  }))
  const pr = shape.prop
  const prop: Prop3D | undefined =
    pr?.kind === 'post' ? { kind: 'post', x: X(pr.x), top: Y(pr.top), bottom: Y(300), r: pr.w / 2 } : pr?.kind === 'cleat' ? { kind: 'cleat', x: X(pr.cx), y: Y(pr.cy), deck: CLEAT_DECK } : undefined
  return { ropes, prop, frame }
}

/** The points up to parameter `cut`, ending exactly at it (as cutSamples does in 2D). */
export function cutPath(pts: P3[], cut: number): P3[] {
  if (cut >= pts[pts.length - 1].t) return pts
  cut = Math.max(cut, pts[0].t)
  const out: P3[] = []
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]
    if (a.t <= cut) {
      out.push(a)
      continue
    }
    const b = pts[i - 1]
    const f = (cut - b.t) / (a.t - b.t)
    out.push({ x: b.x + (a.x - b.x) * f, y: b.y + (a.y - b.y) * f, z: b.z + (a.z - b.z) * f, t: cut })
    break
  }
  return out
}

/** How many whole segments of the path lie before `cut` (for a tube's draw range). */
export function segmentsBefore(pts: P3[], cut: number): number {
  let n = 0
  while (n < pts.length - 1 && pts[n + 1].t <= cut + 1e-9) n++
  return n
}

export const toneAt = (st: Strand, t: number): Tone => {
  let tone = st.tones[0].tone
  for (const b of st.tones) if (t >= b.at) tone = b.tone
  return tone
}

/** Closest approach between two parts of rope that aren't neighbours along it, less their radii (tests use this). */
export function minClearance(model: Knot3DModel): { gap: number; where: [number, number] } {
  let best = { gap: Infinity, where: [0, 0] as [number, number] }
  const arc = model.ropes.map(r => {
    let s = 0
    return r.pts.map((p, i) => (i ? (s += Math.hypot(p.x - r.pts[i - 1].x, p.y - r.pts[i - 1].y, p.z - r.pts[i - 1].z)) : 0))
  })
  model.ropes.forEach((A, a) =>
    model.ropes.forEach((B, b) => {
      if (b < a) return
      for (let i = 0; i < A.pts.length; i++) {
        for (let j = a === b ? i + 1 : 0; j < B.pts.length; j++) {
          const rr = A.r + B.r
          // along one rope, parts within a few diameters of each other are simply the rope bending
          if (a === b && arc[a][j] - arc[a][i] < Math.PI * rr) continue
          const p = A.pts[i]
          const q = B.pts[j]
          const g = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) - rr
          if (g < best.gap) best = { gap: g, where: [p.x + model.frame.cx, model.frame.cy - p.y] }
        }
      }
    }),
  )
  return best
}
