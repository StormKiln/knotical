/**
 * A deliberately simple model of a small sailboat under power, seen from above, for the "back out of the slip"
 * sandbox. Units are drawing pixels and seconds; headings are degrees clockwise from up (north).
 *
 * What it teaches, and so what the tests pin down:
 * - The rudder only steers with water flowing past it: boat speed, plus the propeller's wash in forward gear.
 * - In reverse the wash goes forward, away from the rudder, so the boat barely steers until it gathers sternway.
 * - Prop walk: in reverse a right-hand propeller walks the stern to port (a left-hand one, to starboard),
 *   strongest before the boat is moving.
 * - Going astern, the stern goes the way the rudder blade points: push the tiller to starboard to send the stern
 *   to port.
 */

export type Gear = -1 | 0 | 1
export type Prop = 'rh' | 'lh'

export interface BoatState {
  x: number
  y: number
  /** heading, degrees clockwise from up */
  h: number
  /** speed through the water along the heading, px/s (negative = going astern) */
  u: number
  /** rate of turn, degrees per second (positive = turning clockwise) */
  r: number
}

export interface Controls {
  gear: Gear
  /** tiller position, -1 (hard to port) … +1 (hard to starboard) */
  tiller: number
  prop: Prop
}

export const AHEAD = 36
export const ASTERN = -24
/** extra flow over the rudder from the propeller wash, forward gear only */
export const WASH = 30
const RUDDER = 0.62
const WALK = 15

/** Turn rate (deg/s) the rudder is asking for, from the water flowing past it. */
export function rudderTurn(u: number, c: Controls) {
  const flow = u + (c.gear === 1 ? WASH : 0)
  // tiller to starboard → blade to port → bow to port when the flow comes from ahead (heading decreases)
  return -RUDDER * c.tiller * flow
}

/** Turn rate (deg/s) from prop walk: only in reverse, strongest before the boat has sternway. */
export function propWalk(u: number, c: Controls) {
  if (c.gear !== -1) return 0
  const side = c.prop === 'rh' ? 1 : -1 // stern to port = bow to starboard = clockwise
  return WALK * side * (1 - 0.6 * Math.min(1, Math.abs(u) / Math.abs(ASTERN)))
}

export function step(s: BoatState, c: Controls, dt: number): BoatState {
  const target = c.gear === 1 ? AHEAD : c.gear === -1 ? ASTERN : 0
  const k = c.gear === 0 ? 0.35 : 1
  const u = s.u + (target - s.u) * Math.min(1, k * dt)
  const want = rudderTurn(u, c) + propWalk(u, c)
  const r = s.r + (want - s.r) * Math.min(1, 2.5 * dt)
  const h = s.h + r * dt
  const rad = (h * Math.PI) / 180
  return { x: s.x + u * Math.sin(rad) * dt, y: s.y - u * Math.cos(rad) * dt, h, u, r }
}

/** Run the model for `seconds` in small steps. */
export function run(s: BoatState, c: Controls, seconds: number, dt = 1 / 60) {
  let out = s
  for (let t = 0; t < seconds - 1e-9; t += dt) out = step(out, c, dt)
  return out
}

/** Hull outline points in the boat's own frame (bow up), for collision tests. */
export const HULL_PTS: [number, number][] = [
  [0, -45],
  [-11, -28],
  [11, -28],
  [-17, -4],
  [17, -4],
  [-15, 24],
  [15, 24],
  [-9, 40],
  [9, 40],
]

export function hullWorld(s: BoatState): [number, number][] {
  const rad = (s.h * Math.PI) / 180
  const c = Math.cos(rad)
  const sn = Math.sin(rad)
  return HULL_PTS.map(([px, py]) => [s.x + px * c - py * sn, s.y + px * sn + py * c])
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export const hits = (pts: [number, number][], rects: Rect[]) => pts.some(([x, y]) => rects.some(r => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h))

/** Knots for the readout, scaled so dead slow astern reads about 1.5 kn and ahead about 2.3 kn. */
export const toKnots = (pxPerSec: number) => Math.abs(pxPerSec) * 0.0625
