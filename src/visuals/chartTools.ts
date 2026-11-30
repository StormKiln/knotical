/**
 * Pure geometry for the plotting tools on the practice chart (ChartMeasure, #429): the zoomed view, the
 * dividers carried to a scale, and parallel rules walked to the compass rose. Everything is in the chart
 * drawing's own units (SVG user units, y down), with north up.
 */
import type { Pt } from './chartMath'

/* ---------------- zoom and pan ---------------- */

/** The view of the drawing: content point p is drawn at (tx + z·p.x, ty + z·p.y). */
export interface View {
  z: number
  tx: number
  ty: number
}
export const HOME_VIEW: View = { z: 1, tx: 0, ty: 0 }
export const Z_MIN = 1
export const Z_MAX = 4

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** Keep the zoom in range and the drawing covering the whole frame (w × h), so you can't pan off the chart. */
export function clampView(v: View, w: number, h: number): View {
  const z = clamp(v.z, Z_MIN, Z_MAX)
  return { z, tx: clamp(v.tx, w * (1 - z), 0), ty: clamp(v.ty, h * (1 - z), 0) }
}

/** Zoom by `factor`, keeping the frame point `p` (where the fingers or the cursor are) fixed. */
export function zoomAbout(v: View, factor: number, p: Pt, w: number, h: number): View {
  const z = clamp(v.z * factor, Z_MIN, Z_MAX)
  const cx = (p.x - v.tx) / v.z
  const cy = (p.y - v.ty) / v.z
  return clampView({ z, tx: p.x - z * cx, ty: p.y - z * cy }, w, h)
}

/** Slide the view by a frame distance (the drawing follows the pointer). */
export function panBy(v: View, dx: number, dy: number, w: number, h: number): View {
  return clampView({ ...v, tx: v.tx + dx, ty: v.ty + dy }, w, h)
}

/** Pan the least amount that brings content point `p` at least `margin` inside the frame. */
export function keepInView(v: View, p: Pt, w: number, h: number, margin = 40): View {
  const sx = v.tx + v.z * p.x
  const sy = v.ty + v.z * p.y
  const m = Math.min(margin, w / 2, h / 2)
  const dx = sx < m ? m - sx : sx > w - m ? w - m - sx : 0
  const dy = sy < m ? m - sy : sy > h - m ? h - m - sy : 0
  return dx || dy ? panBy(v, dx, dy, w, h) : v
}

export const viewTransform = (v: View) => `translate(${v.tx} ${v.ty}) scale(${v.z})`

/* ---------------- dividers ---------------- */

/** Where the dividers are: on the chart between the two points, carried off them, or laid on a scale. */
export type Lay = { on: 'chart' } | { on: 'free'; c: Pt } | { on: 'lat'; side: 'left' | 'right'; mid: number } | { on: 'lon'; mid: number }

/** The chart's printed scales: the line the dividers' points sit on along each one, and the scale's extent. */
export interface Scales {
  latLeftX: number
  latRightX: number
  lonY: number
  top: number
  bottom: number
  left: number
  right: number
}

/** Centre a span of `spread` at `mid`, slid only as far as it takes to stay on a scale running lo to hi. */
export const clampSpan = (mid: number, spread: number, lo: number, hi: number) => (spread >= hi - lo ? (lo + hi) / 2 : clamp(mid, lo + spread / 2, hi - spread / 2))

/**
 * Where dividers carried to centre `c` (the midpoint between their points) come to rest: laid on a scale when
 * they are within `snap` of it, otherwise loose on the chart.
 */
export function layDividers(c: Pt, spread: number, s: Scales, snap = 24): Lay {
  const alongLat = c.y > s.top - snap && c.y < s.bottom + snap
  const alongLon = c.x > s.left - snap && c.x < s.right + snap
  const dl = Math.abs(c.x - s.latLeftX)
  const dr = Math.abs(c.x - s.latRightX)
  const dt = Math.abs(c.y - s.lonY)
  const best = Math.min(alongLat ? dl : Infinity, alongLat ? dr : Infinity, alongLon ? dt : Infinity)
  if (best >= snap) return { on: 'free', c }
  if (best === dt) return { on: 'lon', mid: clampSpan(c.x, spread, s.left, s.right) }
  return { on: 'lat', side: best === dl ? 'left' : 'right', mid: clampSpan(c.y, spread, s.top, s.bottom) }
}

/* ---------------- parallel rules ---------------- */

/** Direction from a to b in degrees true, on a north-up chart (000 up, 090 right). */
export function bearingTrue(a: Pt, b: Pt) {
  return norm360((Math.atan2(b.x - a.x, -(b.y - a.y)) * 180) / Math.PI)
}
export const norm360 = (d: number) => ((d % 360) + 360) % 360
/** 3-figure bearing: 7 → "007°". */
export const fmtBearing = (d: number) => `${String(Math.round(norm360(d)) % 360).padStart(3, '0')}°`

/** Parallel rules: two rulers, each RULE_W wide and RULE_LEN long, RULE_GAP apart, lying along `angle` (degrees true). */
export const RULE_W = 16
export const RULE_GAP = 14
export const RULE_LEN = 300
export interface Rules {
  c: Pt
  angle: number
}
/** Sideways offsets of the four long edges from the rules' centre line. */
export const EDGES = [-(RULE_GAP / 2 + RULE_W), -RULE_GAP / 2, RULE_GAP / 2, RULE_GAP / 2 + RULE_W]

const dirOf = (angle: number): Pt => ({ x: Math.sin((angle * Math.PI) / 180), y: -Math.cos((angle * Math.PI) / 180) })
/** The rules' sideways unit vector (90° clockwise from `angle`). */
const normalOf = (angle: number): Pt => ({ x: Math.cos((angle * Math.PI) / 180), y: Math.sin((angle * Math.PI) / 180) })

/** Lay the rules with their outermost edge along the line from a to b. */
export function rulesOnLine(a: Pt, b: Pt): Rules {
  const angle = bearingTrue(a, b)
  const n = normalOf(angle)
  const off = EDGES[EDGES.length - 1]
  return { angle, c: { x: (a.x + b.x) / 2 - n.x * off, y: (a.y + b.y) / 2 - n.y * off } }
}

/** The edge that passes within `tol` of point p (and alongside the rules, not beyond their ends), if any. */
export function edgeThrough(r: Rules, p: Pt, tol = 1.5): number | null {
  const n = normalOf(r.angle)
  const d = dirOf(r.angle)
  const along = (p.x - r.c.x) * d.x + (p.y - r.c.y) * d.y
  if (Math.abs(along) > RULE_LEN / 2) return null
  const side = (p.x - r.c.x) * n.x + (p.y - r.c.y) * n.y
  let best: number | null = null
  for (const e of EDGES) if (Math.abs(side - e) <= tol && (best === null || Math.abs(side - e) < Math.abs(side - best))) best = e
  return best
}

/** If an edge is within `tol` of p, slide the rules sideways (keeping them parallel) so it runs exactly through p. */
export function snapRules(r: Rules, p: Pt, tol = 8): Rules {
  const e = edgeThrough(r, p, tol)
  if (e === null) return r
  const n = normalOf(r.angle)
  const side = (p.x - r.c.x) * n.x + (p.y - r.c.y) * n.y
  const s = side - e
  return { ...r, c: { x: r.c.x + n.x * s, y: r.c.y + n.y * s } }
}

/**
 * Walk the rules, keeping them parallel, until an edge runs through p: the nearest such placement, with p
 * part-way along the rules so the edge can be read across the rose.
 */
export function rulesThrough(r: Rules, p: Pt): Rules {
  const n = normalOf(r.angle)
  const d = dirOf(r.angle)
  const along = clamp((r.c.x - p.x) * d.x + (r.c.y - p.y) * d.y, -RULE_LEN / 4, RULE_LEN / 4)
  let best: Rules | null = null
  let bestD = Infinity
  for (const e of EDGES) {
    const c = { x: p.x - n.x * e + d.x * along, y: p.y - n.y * e + d.y * along }
    const dist = Math.hypot(c.x - r.c.x, c.y - r.c.y)
    if (dist < bestD) {
      bestD = dist
      best = { ...r, c }
    }
  }
  return best!
}

/** Move the rules by (dx, dy) without turning them. */
export const walkRules = (r: Rules, dx: number, dy: number): Rules => ({ ...r, c: { x: r.c.x + dx, y: r.c.y + dy } })

/** A rectangle in drawing units. */
export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

/**
 * Slide rules that lie across point p along their own length (so the edge through p stays put) the least
 * distance that keeps them, corners and all, inside `box`, with p still at least `margin` in from either end.
 * Where they can't fit (near a corner, at some angles), split the overhang evenly between the two sides they
 * stick out of.
 */
export function slideWithin(r: Rules, p: Pt, box: Box, margin = 20): Rules {
  const d = dirOf(r.angle)
  const half = RULE_LEN / 2
  const width = EDGES[EDGES.length - 1]
  // t moves the centre to c + t·d; p then sits `pAlong - t` along the rules from their centre
  const pAlong = (p.x - r.c.x) * d.x + (p.y - r.c.y) * d.y
  let lo = -Infinity
  let hi = Infinity
  // dc: the rules' direction along this axis; dn: their sideways direction, which their width reaches along
  const fit = (c: number, dc: number, dn: number, min: number, max: number) => {
    if (Math.abs(dc) < 1e-9) return
    const reach = Math.abs(dc) * half + Math.abs(dn) * width
    const a = (min + reach - c) / dc
    const b = (max - reach - c) / dc
    lo = Math.max(lo, dc > 0 ? a : b)
    hi = Math.min(hi, dc > 0 ? b : a)
  }
  fit(r.c.x, d.x, d.y, box.left, box.right)
  fit(r.c.y, d.y, d.x, box.top, box.bottom)
  const inBox = lo <= hi ? clamp(0, lo, hi) : (lo + hi) / 2
  const t = clamp(inBox, pAlong - half + margin, pAlong + half - margin)
  return { ...r, c: { x: r.c.x + d.x * t, y: r.c.y + d.y * t } }
}

/** How far the rules' corners stick out of `box`, at worst (0 when they lie wholly inside it). */
export function overhang(r: Rules, box: Box): number {
  const d = dirOf(r.angle)
  const n = normalOf(r.angle)
  const w = EDGES[EDGES.length - 1]
  let worst = 0
  for (const k of [-1, 1])
    for (const j of [-1, 1]) {
      const x = r.c.x + (k * d.x * RULE_LEN) / 2 + j * n.x * w
      const y = r.c.y + (k * d.y * RULE_LEN) / 2 + j * n.y * w
      worst = Math.max(worst, box.left - x, x - box.right, box.top - y, y - box.bottom)
    }
  return worst
}

/**
 * Walk the rules to p and lay them there inside the box: of the placements with an edge through p, the one that
 * sticks out least, and of those the nearest.
 */
export function rulesToPoint(r: Rules, p: Pt, box: Box): Rules {
  const n = normalOf(r.angle)
  const d = dirOf(r.angle)
  const along = clamp((r.c.x - p.x) * d.x + (r.c.y - p.y) * d.y, -RULE_LEN / 4, RULE_LEN / 4)
  const placed = EDGES.map(e => slideWithin({ ...r, c: { x: p.x - n.x * e + d.x * along, y: p.y - n.y * e + d.y * along } }, p, box))
  const score = (q: Rules) => [Math.round(overhang(q, box)), Math.hypot(q.c.x - r.c.x, q.c.y - r.c.y)]
  return placed.reduce((best, q) => {
    const [ob, db] = score(best)
    const [oq, dq] = score(q)
    return oq < ob || (oq === ob && dq < db) ? q : best
  })
}
