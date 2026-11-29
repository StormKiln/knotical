import { norm } from './sailing'

/**
 * Rule 7 by eye (#386): you at the helm of A, heading north at a steady speed, watching B approach. The scene is
 * built from the relative bearing and range, so what the student sees is exactly what the question keys: `drift` is
 * how many degrees the bearing of B moves over the run, 0 for a steady bearing, negative when it draws ahead (towards
 * your bow) and positive when it draws aft.
 */
export interface WatchSpec {
  /** which bow B starts on */
  side: 'starboard' | 'port'
  /** B's bearing off your bow at the start, degrees (30-65) */
  start: number
  /** change in that angle over the run: 0, -8 (draws ahead) or 8 (draws aft) */
  drift: number
}

/** The seconds the scene plays for, and the moments the filmstrip and bearing lines are taken at. */
export const WATCH_SECONDS = 4
export const WATCH_MOMENTS = [0, 0.5, 1] as const

export const WATCH_W = 400
export const WATCH_H = 290
const RANGE0 = 175
/** B's range at the end, as a share of its range at the start: it closes in every draw */
const CLOSE = 0.4
const YOU0 = { x: 200, y: 255 }
const YOU_RUN = 85

export interface WatchFrame {
  you: { x: number; y: number }
  other: { x: number; y: number }
  /** B's heading in degrees clockwise from north, along its track */
  otherHeading: number
  /** B's angle off your bow, 0-180, and which side */
  angle: number
  side: 'starboard' | 'port'
  range: number
}

const dir = (bearing: number) => ({ x: Math.sin((bearing * Math.PI) / 180), y: -Math.cos((bearing * Math.PI) / 180) })

function at(spec: WatchSpec, u: number) {
  const sign = spec.side === 'starboard' ? 1 : -1
  const angle = spec.start + spec.drift * u
  const range = RANGE0 * (1 - (1 - CLOSE) * u)
  const you = { x: YOU0.x, y: YOU0.y - YOU_RUN * u }
  const d = dir(sign * angle)
  return { you, other: { x: you.x + d.x * range, y: you.y + d.y * range }, angle, range }
}

/** The scene `u` of the way through the run (0 at the start, 1 at the end). */
export function watchFrame(spec: WatchSpec, u: number): WatchFrame {
  const f = at(spec, u)
  // B's heading is the direction it is moving over a short stretch round this moment
  const a = at(spec, Math.max(0, u - 0.05))
  const b = at(spec, Math.min(1, u + 0.05))
  const heading = norm((Math.atan2(b.other.x - a.other.x, -(b.other.y - a.other.y)) * 180) / Math.PI)
  return { ...f, otherHeading: heading, side: spec.side, range: f.range }
}

/** "B is 40° on your starboard bow", for a moment of the run. */
export const bowText = (f: WatchFrame) => `${Math.round(f.angle)}° on your ${f.side} bow`

/** What a screen reader hears instead of watching: the three bearings and that B is closer each time, never the conclusion. */
export function watchLabel(spec: WatchSpec): string {
  const [a, b, c] = WATCH_MOMENTS.map(u => watchFrame(spec, u))
  return `Boat A, with you at the helm, heading north. Boat B is ${bowText(a)}, then ${Math.round(b.angle)}°, then ${Math.round(c.angle)}°, and closer each time.`
}

/** Which way B's bearing moved: what the picture shows, for keying and explanations. */
export const bearingTrend = (spec: WatchSpec): 'steady' | 'ahead' | 'aft' => (spec.drift === 0 ? 'steady' : spec.drift < 0 ? 'ahead' : 'aft')
