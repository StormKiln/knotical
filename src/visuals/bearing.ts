import { norm } from './sailing'

/**
 * Rule 7 geometry: watching another boat's bearing. If the compass bearing (or its position against a stanchion,
 * on a steady course) doesn't change while the range closes, risk of collision exists. Pure, unit-tested; the
 * steady-bearing widget draws from it.
 */

export interface Mover {
  x: number
  y: number
  /** degrees clockwise from north (up the picture) */
  heading: number
  /** picture units per step */
  speed: number
}

export interface BearingSample {
  step: number
  you: { x: number; y: number }
  other: { x: number; y: number }
  /** true bearing of the other boat from you, degrees clockwise from north */
  bearing: number
  /** the same, relative to your bow: 0 dead ahead, 90 on the starboard beam, 270 on the port beam */
  relative: number
  range: number
}

const dir = (h: number) => {
  const r = (h * Math.PI) / 180
  return { x: Math.sin(r), y: -Math.cos(r) }
}
const at = (m: Mover, step: number) => {
  const d = dir(m.heading)
  return { x: m.x + d.x * m.speed * step, y: m.y + d.y * m.speed * step }
}

/** Positions, bearing and range every `every` steps from 0 to `steps`, both boats holding course and speed. */
export function bearingSeries(you: Mover, other: Mover, steps: number, every = 1): BearingSample[] {
  const out: BearingSample[] = []
  for (let step = 0; step <= steps; step += every) {
    const a = at(you, step)
    const b = at(other, step)
    const bearing = norm((Math.atan2(b.x - a.x, -(b.y - a.y)) * 180) / Math.PI)
    out.push({ step, you: a, other: b, bearing, relative: norm(bearing - you.heading), range: Math.hypot(b.x - a.x, b.y - a.y) })
  }
  return out
}

/** Signed change from a to b in degrees, -180..180. */
export const bearingChange = (a: number, b: number) => norm(b - a + 180) - 180

/** Steps in a preset run: both scenes stop well before the boats would meet. */
export const BEARING_STEPS = 130

/** Where both boats would be at step `T` if neither changes anything. */
const MEET = { x: 215, y: 92 }
const T = 170

function towards(heading: number, speed: number): Mover {
  const d = dir(heading)
  return { x: MEET.x - d.x * speed * T, y: MEET.y - d.y * speed * T, heading, speed }
}

export type BearingPreset = 'collision' | 'clear'

/**
 * Two presets with the same start picture: you (heading 50°, port tack) and a boat on your starboard bow (heading 310°, starboard tack).
 * "collision": both would reach the same spot at the same moment, so the bearing never changes.
 * "clear": the other boat is slower, so it falls behind the meeting point and its bearing draws aft: it will pass
 * astern of you.
 */
export function bearingPreset(p: BearingPreset): { you: Mover; other: Mover } {
  const you = towards(50, 1)
  const other = towards(310, 0.85)
  if (p === 'clear') other.speed = 0.55
  return { you, other }
}
