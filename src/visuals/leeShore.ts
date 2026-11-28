/**
 * Geometry for the lee shore explorer: a fictional bay with an island, seen from above (SVG coordinates, y down,
 * north up). Bearings are degrees clockwise from north. Wind directions are where the wind blows FROM.
 */

export interface Pt {
  x: number
  y: number
}

export type Side = 'N' | 'E' | 'S' | 'W' | 'island'
export type ShoreKind = 'lee' | 'weather' | 'along'

export interface Shore {
  a: Pt
  b: Pt
  /** unit normal pointing off the land, into the water */
  n: Pt
  side: Side
}

export const VIEW = { w: 640, h: 440 }
export const CENTRE: Pt = { x: 320, y: 220 }
/** One nautical mile in chart units (the bay is about 2.7 NM across). */
export const NM = 200

export const norm = (a: number) => ((a % 360) + 360) % 360
const rad = (d: number) => (d * Math.PI) / 180

/** Unit vector for a bearing. */
export const dir = (bearing: number): Pt => ({ x: Math.sin(rad(bearing)), y: -Math.cos(rad(bearing)) })
export const bearingOf = (v: Pt) => norm((Math.atan2(v.x, -v.y) * 180) / Math.PI)

/** Which way the air (and a drifting boat) moves: straight downwind. */
export const downwind = (windFrom: number) => norm(windFrom + 180)

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const
export const compass = (bearing: number) => COMPASS[Math.round(norm(bearing) / 45) % 8]
export const COMPASS_WORD: Record<(typeof COMPASS)[number], string> = { N: 'north', NE: 'northeast', E: 'east', SE: 'southeast', S: 'south', SW: 'southwest', W: 'west', NW: 'northwest' }

function blob(c: Pt, rx: number, ry: number, n: number, wobble: (t: number) => number): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI
    const f = wobble(t)
    return { x: +(c.x + rx * f * Math.sin(t)).toFixed(1), y: +(c.y - ry * f * Math.cos(t)).toFixed(1) }
  })
}

/** The bay's shoreline (water inside) and an island (land inside). */
export const LAKE = blob(CENTRE, 272, 178, 56, t => 1 + 0.075 * Math.sin(3 * t + 0.5) + 0.05 * Math.sin(5 * t + 1.3) + 0.035 * Math.cos(2 * t))
export const ISLAND_CENTRE: Pt = { x: 430, y: 150 }
export const ISLAND = blob(ISLAND_CENTRE, 40, 28, 16, t => 1 + 0.16 * Math.sin(2 * t + 0.7) + 0.08 * Math.sin(3 * t))

export function inside(poly: Pt[], p: Pt) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c
  }
  return c
}

export const inWater = (p: Pt) => inside(LAKE, p) && !inside(ISLAND, p)

function sideOf(p: Pt): Side {
  return (['N', 'E', 'S', 'W'] as const)[Math.round(bearingOf({ x: p.x - CENTRE.x, y: p.y - CENTRE.y }) / 90) % 4]
}

function edges(poly: Pt[], island: boolean): Shore[] {
  return poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    let n = { x: (b.y - a.y) / len, y: -(b.x - a.x) / len }
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    if (!inWater({ x: mid.x + n.x * 2, y: mid.y + n.y * 2 })) n = { x: -n.x, y: -n.y }
    return { a, b, n, side: island ? 'island' : sideOf(mid) }
  })
}

export const SHORES: Shore[] = [...edges(LAKE, false), ...edges(ISLAND, true)]

/**
 * How the wind meets a stretch of shore. It's a lee shore when the wind blows onto it (from the water
 * towards the land), a weather shore when it blows off it, and neither when it blows roughly along it.
 */
export function shoreKind(s: Pick<Shore, 'n'>, windFrom: number): ShoreKind {
  const t = dir(downwind(windFrom))
  const c = t.x * s.n.x + t.y * s.n.y
  if (c < -0.26) return 'lee'
  if (c > 0.26) return 'weather'
  return 'along'
}

/** How directly the wind blows onto the shore: −1 straight onshore, +1 straight offshore. */
export const onshore = (s: Pick<Shore, 'n'>, windFrom: number) => {
  const t = dir(downwind(windFrom))
  return t.x * s.n.x + t.y * s.n.y
}

export interface Hit {
  point: Pt
  dist: number
  shore: Shore
}

/** The first shore met going from `p` along `bearing`. */
export function cast(p: Pt, bearing: number): Hit | null {
  const d = dir(bearing)
  let best: Hit | null = null
  for (const s of SHORES) {
    const ex = s.b.x - s.a.x
    const ey = s.b.y - s.a.y
    const den = d.x * ey - d.y * ex
    if (Math.abs(den) < 1e-9) continue
    const t = ((s.a.x - p.x) * ey - (s.a.y - p.y) * ex) / den
    const u = ((s.a.x - p.x) * d.y - (s.a.y - p.y) * d.x) / den
    if (t > 1e-6 && u >= 0 && u <= 1 && (!best || t < best.dist)) best = { point: { x: p.x + d.x * t, y: p.y + d.y * t }, dist: t, shore: s }
  }
  return best
}

/** Where a boat with no power ends up: straight downwind onto the lee shore. */
export const driftHit = (p: Pt, windFrom: number) => cast(p, downwind(windFrom))
/** The weather shore relative to the boat: straight upwind. */
export const upwindHit = (p: Pt, windFrom: number) => cast(p, windFrom)

/** Where the boat sits in the quiz pictures. */
export const QUIZ_BOAT: Pt = { x: 300, y: 240 }
export const SIDE_LETTER: Record<Exclude<Side, 'island'>, string> = { N: 'A', E: 'B', S: 'C', W: 'D' }
/** Points on each side's shore for the A–D labels in the quiz pictures. */
export const SIDE_LABEL_AT: Record<Exclude<Side, 'island'>, Pt> = Object.fromEntries(
  (['N', 'E', 'S', 'W'] as const).map(s => {
    const b = { N: 0, E: 90, S: 180, W: 270 }[s]
    return [s, cast(CENTRE, b)!.point]
  }),
) as Record<Exclude<Side, 'island'>, Pt>

/** Compass side the wind is blowing from or to, for a near-cardinal wind. */
export const sideFor = (bearing: number) => (['N', 'E', 'S', 'W'] as const)[Math.round(norm(bearing) / 90) % 4]
