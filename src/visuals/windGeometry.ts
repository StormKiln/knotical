/**
 * Pure geometry for the wind figures (Section I Parts D and E): the sailing circle, the head-to-wind-to-run strip and
 * the windward/leeway scene. SVG coordinates, y down, north (where the wind blows from) up. Bearings are degrees
 * clockwise from north.
 */
import { NO_GO, POINTS, TYPICAL, norm, pointOfSail, tackOf, trim, twa, type PointName, type Tack } from './sailing'
import { COMPASS_WORD, compass } from './leeShore'

export interface Pt {
  x: number
  y: number
}

export const rad = (d: number) => (d * Math.PI) / 180
/** A point `r` from the origin on a bearing. */
export const polar = (bearing: number, r: number, o: Pt = { x: 0, y: 0 }): Pt => ({ x: +(o.x + Math.sin(rad(bearing)) * r).toFixed(2), y: +(o.y - Math.cos(rad(bearing)) * r).toFixed(2) })

/** The point names as the deck says them. */
export const SHORT: Record<PointName, string> = {
  'In irons (no-go zone)': 'In irons',
  'Close-hauled': 'Close-hauled',
  'Close reach': 'Close reach',
  'Beam reach': 'Beam reach',
  'Broad reach': 'Broad reach',
  Running: 'Run',
}

export interface CircleBoat {
  point: PointName
  tack: Tack
  /** the boat's heading (wind from 0) */
  heading: number
  /** where it is drawn on the circle: spread evenly so neighbours never overlap, whatever their heading */
  at: number
}

/** Bearings the boats sit at round the circle (one per point, mirrored for the other tack). */
const SPOT: Record<(typeof POINTS)[number], number> = { 'Close-hauled': 40, 'Close reach': 70, 'Beam reach': 100, 'Broad reach': 132, Running: 161 }

/**
 * The deck's sailing circle: five points of sail on each tack, mirrored, plus one boat head to wind. Port tack boats
 * are on the right of the circle (wind over their port side), starboard tack on the left.
 */
export const CIRCLE_BOATS: CircleBoat[] = [
  { point: 'In irons (no-go zone)', tack: 'none', heading: 0, at: 0 },
  ...POINTS.flatMap(p => {
    const a = TYPICAL[p][0]
    return [
      { point: p, tack: 'port' as const, heading: a, at: SPOT[p] },
      { point: p, tack: 'starboard' as const, heading: 360 - a, at: 360 - SPOT[p] },
    ]
  }),
]

/** Sail angle off the centreline, rounded to 5° for reading out (0 when luffing head to wind). */
export const sailAngle = (heading: number) => {
  const t = trim(heading)
  return t.luffing ? 0 : Math.round(t.angle / 5) * 5
}

/** Head to wind round to a run on port tack: the boat bearing away clockwise, sails eased point by point. */
export const STRIP: { point: PointName; heading: number; wingOnWing?: boolean }[] = [
  { point: 'In irons (no-go zone)', heading: 0 },
  ...POINTS.map(p => ({ point: p as PointName, heading: p === 'Running' ? 180 : TYPICAL[p][0], wingOnWing: p === 'Running' })),
]

/* ---------- the windward/leeway scene ---------- */

/** Boat on a beam reach heading east, wind from the north (top). */
export const SCENE = { w: 460, h: 264, boat: { x: 140, y: 150 }, scale: 2, heading: 90, leeway: 12, len: 250 }
/** The boat is drawn 64 units long at scale 1 (bow 32 ahead of its centre), 26 wide. */
const HALF_LEN = 32
const HALF_BEAM = 13

export function sceneGeometry(s = SCENE) {
  const bow = polar(s.heading, HALF_LEN * s.scale, s.boat)
  const headingEnd = polar(s.heading, s.len, bow)
  const cogEnd = polar(s.heading + s.leeway, s.len / Math.cos(rad(s.leeway)), bow)
  const arcR = s.len * 0.42
  const arcA = polar(s.heading, arcR, bow)
  const arcB = polar(s.heading + s.leeway, arcR, bow)
  const arcMid = polar(s.heading + s.leeway / 2, arcR, bow)
  /** the middle of the boat's windward and leeward sides (beam reach, so north and south of the hull) */
  const windwardSide = polar(s.heading - 90, HALF_BEAM * s.scale - 2, s.boat)
  const leewardSide = polar(s.heading + 90, HALF_BEAM * s.scale - 2, s.boat)
  return { bow, headingEnd, cogEnd, arc: `M${arcA.x} ${arcA.y} A${arcR} ${arcR} 0 0 1 ${arcB.x} ${arcB.y}`, arcMid, windwardSide, leewardSide }
}

/**
 * How far off its heading a boat slips, in degrees, for a boat speed through the water (knots) in a steady breeze:
 * the same sideways push gives a bigger angle the slower the boat moves forward (Section I Part D, slide 11).
 * Exaggerated so it shows in a picture: real boats make a few degrees.
 */
export function leewayAngle(speedKn: number, push = 0.7) {
  const v = Math.max(0.5, speedKn)
  return +((Math.atan2(push, v) * 180) / Math.PI).toFixed(1)
}

/* ---------- the rotate-the-wind explorer (Section I Part D, slides 5–9, 15–16) ---------- */

const ADJ: Record<keyof typeof COMPASS_WORD, string> = { N: 'northerly', NE: 'north-easterly', E: 'easterly', SE: 'south-easterly', S: 'southerly', SW: 'south-westerly', W: 'westerly', NW: 'north-westerly' }

/** A wind's name: always for where it blows FROM. */
export function windName(from: number) {
  const c = compass(from)
  return { short: c, word: COMPASS_WORD[c], adj: ADJ[c] }
}

/** The boat's relationship to a wind from any direction (both bearings clockwise from north). */
export function windRelation(heading: number, windFrom: number) {
  const rel = norm(heading - windFrom)
  const tack = tackOf(rel)
  // on a dead run the tack is named opposite the boom (it goes to the side trim() puts it)
  const runTack = tack === 'none' && twa(rel) === 180 ? (trim(rel).side > 0 ? 'port' : 'starboard') : null
  return { angle: Math.round(twa(rel)), tack, point: pointOfSail(rel), windward: tack === 'none' ? null : tack, leeward: tack === 'none' ? null : tack === 'port' ? 'starboard' : 'port', runTack } as const
}

/** The closest a boat heads up to in the explorer: just outside the no-go zone, close-hauled. */
export const CLOSEST = NO_GO + 2

/**
 * Turn the boat `step` degrees towards the wind (head up) or away from it (bear away) and return the new heading,
 * unwrapped (so a tween turns the short way). Heading up stops at close-hauled; bearing away stops at a dead run,
 * short of a gybe. In irons, heading up does nothing and bearing away falls off onto port tack.
 */
export function turn(heading: number, windFrom: number, dir: 'up' | 'away', step = 15) {
  const rel = norm(heading - windFrom)
  const a = twa(rel)
  const sign = rel > 180 ? -1 : 1 // port tack (or head to wind / dead run): the heading is clockwise of the wind
  const target = dir === 'up' ? (a <= CLOSEST ? a : Math.max(CLOSEST, a - step)) : Math.min(180, a + step)
  return heading + sign * (target - a)
}

/** Which way leeway sets the boat: degrees added to the heading to get the course over ground (0 head to wind or dead downwind). */
export function leewayOffset(heading: number, windFrom: number, speedKn: number) {
  const r = windRelation(heading, windFrom)
  if (r.tack === 'none' || r.angle < NO_GO) return 0
  const size = leewayAngle(speedKn) * Math.sin((r.angle * Math.PI) / 180)
  return +(r.tack === 'port' ? size : -size).toFixed(1)
}
