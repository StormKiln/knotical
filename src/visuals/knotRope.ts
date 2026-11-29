/**
 * Rope geometry for the knot drawings (#237). A strand is a list of points [x, y, z] that a Catmull-Rom spline
 * runs through; z says which part lies on top where two parts cross (higher is over), and whether a part is in
 * front of (z ≥ 0) or behind (z < 0) a post, spar or cleat horn. Crossings are found from the samples, so the
 * drawings only have to say "over" or "under" at each point; the renderer cuts the under part.
 */

export type Pt = readonly [x: number, y: number, z: number]
export type Tone = 'standing' | 'working' | 'second'

export interface Strand {
  pts: readonly Pt[]
  /** rope diameter in viewBox units */
  w: number
  /** colour bands by point index: the tone from `at` onwards */
  tones: readonly { at: number; tone: Tone }[]
  /** the far end runs off the picture (no whipping drawn there) */
  open?: 'start' | 'end' | 'both'
}

export type Prop =
  | { kind: 'post'; x: number; w: number; top: number }
  | { kind: 'spar'; y: number; h: number }
  | { kind: 'cleat'; cx: number; cy: number }

export interface Shape {
  strands: readonly Strand[]
  prop?: Prop
  /** draw the whole picture this much bigger about a centre (rope included) */
  zoom?: { k: number; cx: number; cy: number }
}

export interface Sample {
  x: number
  y: number
  z: number
  /** spline parameter: point index, fractional between points */
  t: number
  /** distance along the strand */
  s: number
}

export const PER_SPAN = 14

const cr = (p0: number, p1: number, p2: number, p3: number, u: number) => {
  const u2 = u * u
  const u3 = u2 * u
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
}

/** Sample a strand's spline, PER_SPAN samples per span, with cumulative length. */
export function sampleStrand(pts: readonly Pt[]): Sample[] {
  const out: Sample[] = []
  const n = pts.length
  const at = (i: number) => pts[Math.max(0, Math.min(n - 1, i))]
  let s = 0
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    for (let k = 0; k < PER_SPAN; k++) {
      const u = k / PER_SPAN
      const x = cr(p0[0], p1[0], p2[0], p3[0], u)
      const y = cr(p0[1], p1[1], p2[1], p3[1], u)
      // z eases linearly between points, so an over or under point holds its value right at the point
      const z = p1[2] + (p2[2] - p1[2]) * (u * u * (3 - 2 * u))
      const prev = out[out.length - 1]
      if (prev) s += Math.hypot(x - prev.x, y - prev.y)
      out.push({ x, y, z, t: i + u, s })
    }
  }
  const last = pts[n - 1]
  const prev = out[out.length - 1]
  s += Math.hypot(last[0] - prev.x, last[1] - prev.y)
  out.push({ x: last[0], y: last[1], z: last[2], t: n - 1, s })
  return out
}

/** The samples up to parameter `cut`, ending exactly at it. */
export function cutSamples(all: Sample[], cut: number): Sample[] {
  if (cut >= all[all.length - 1].t) return all
  // an eased animation can ask for a cut just before the first sample; start from the first sample instead
  cut = Math.max(cut, all[0].t)
  const out: Sample[] = []
  for (let i = 0; i < all.length; i++) {
    const a = all[i]
    if (a.t <= cut) out.push(a)
    else {
      const b = all[i - 1]
      const f = (cut - b.t) / (a.t - b.t)
      out.push({ x: b.x + (a.x - b.x) * f, y: b.y + (a.y - b.y) * f, z: b.z + (a.z - b.z) * f, t: cut, s: b.s + (a.s - b.s) * f })
      break
    }
  }
  return out
}

export interface Crossing {
  x: number
  y: number
  /** strand index and sample index of the part on top, and of the part underneath */
  over: { strand: number; i: number; t: number; z: number }
  under: { strand: number; i: number; t: number; z: number }
}

const segHit = (a: Sample, b: Sample, c: Sample, d: Sample) => {
  const r1 = b.x - a.x
  const r2 = b.y - a.y
  const s1 = d.x - c.x
  const s2 = d.y - c.y
  const den = r1 * s2 - r2 * s1
  if (Math.abs(den) < 1e-9) return null
  const u = ((c.x - a.x) * s2 - (c.y - a.y) * s1) / den
  const v = ((c.x - a.x) * r2 - (c.y - a.y) * r1) / den
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return null
  return { u, v, x: a.x + r1 * u, y: a.y + r2 * u }
}

/** Every place one part of the rope crosses another, with which one is on top. */
export function findCrossings(samples: Sample[][]): Crossing[] {
  const out: Crossing[] = []
  for (let p = 0; p < samples.length; p++) {
    for (let q = p; q < samples.length; q++) {
      const A = samples[p]
      const B = samples[q]
      for (let i = 0; i < A.length - 1; i++) {
        for (let j = p === q ? i + 3 : 0; j < B.length - 1; j++) {
          const h = segHit(A[i], A[i + 1], B[j], B[j + 1])
          if (!h) continue
          const za = A[i].z + (A[i + 1].z - A[i].z) * h.u
          const zb = B[j].z + (B[j + 1].z - B[j].z) * h.v
          const ta = A[i].t + (A[i + 1].t - A[i].t) * h.u
          const tb = B[j].t + (B[j + 1].t - B[j].t) * h.v
          const a = { strand: p, i, t: ta, z: za }
          const b = { strand: q, i: j, t: tb, z: zb }
          out.push(za >= zb ? { x: h.x, y: h.y, over: a, under: b } : { x: h.x, y: h.y, over: b, under: a })
        }
      }
    }
  }
  return out
}

/** Is the point inside the prop's outline (where a part behind it is hidden)? */
export function insideProp(prop: Prop, x: number, y: number): boolean {
  switch (prop.kind) {
    case 'post':
      return x > prop.x - prop.w / 2 && x < prop.x + prop.w / 2 && y > prop.top
    case 'spar':
      return y > prop.y - prop.h / 2 && y < prop.y + prop.h / 2
    case 'cleat': {
      const dx = (x - prop.cx) / 62
      const dy = (y - prop.cy) / 9
      return dx * dx + dy * dy < 1
    }
  }
}

export const toPath = (s: readonly { x: number; y: number }[]) => s.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')
