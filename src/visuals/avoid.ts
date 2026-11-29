import type { RowBoat } from './spec'
import type { RowCase } from './rightOfWay'
import { NO_GO, norm, tackOf } from './sailing'
import { turn } from './rotateScene'

/**
 * The avoiding action that answers a right-of-way case, as a short simulation the trainer can play back: the
 * give-way boat alters course and passes astern of the stand-on boat (crossing, power/sail, opposite and same tack),
 * both boats alter to starboard and pass port to port (head-on), or the overtaking boat swings out and keeps clear
 * until it is past (overtaking). The stand-on boat holds its course and speed (Rule 17). Pure geometry, unit-tested.
 */

export interface TrackPoint {
  x: number
  y: number
  heading: number
}

export interface Avoidance {
  /** one track per boat label, every track the same length (one point per step) */
  tracks: Record<string, TrackPoint[]>
  /** labels of the boats that alter course */
  movers: string[]
}

const rad = (d: number) => (d * Math.PI) / 180
const dir = (h: number) => ({ x: Math.sin(rad(h)), y: -Math.cos(rad(h)) })
/** heading from p to q, degrees clockwise from north (SVG y grows downwards) */
const bearing = (p: { x: number; y: number }, q: { x: number; y: number }) => norm((Math.atan2(q.x - p.x, -(q.y - p.y)) * 180) / Math.PI)
/** signed smallest turn from a to b, -180..180, positive = to starboard */
const delta = (a: number, b: number) => norm(b - a + 180) - 180

/** Relative bearing of `to` from `from`'s bow, degrees clockwise. */
export const relativeBearing = (from: TrackPoint, to: { x: number; y: number }) => norm(bearing(from, to) - from.heading)

/** A sailboat can't point inside the no-go zone or run dead downwind without gybing: keep it on its own tack. */
function sailable(h: number, tack: 'port' | 'starboard') {
  const min = NO_GO
  const max = 172
  // wind angle measured towards this tack's side: 0..180 while on the tack, past 180 once the bow crosses the wind
  // (or the stern, running by the lee)
  const a = tack === 'port' ? norm(h) : norm(-h)
  const clamped = a > 180 ? (a > 270 ? min : max) : Math.min(max, Math.max(min, a))
  return tack === 'port' ? clamped : norm(-clamped)
}

const STEPS = 110
const TURN = 4 // degrees per step

interface Sim {
  boat: RowBoat
  p: TrackPoint
  speed: number
  /** chooses the heading wanted at this step */
  steer: (self: TrackPoint, step: number) => number
  /** speed at this step, if it changes (the give-way boat slows while it waits to pass astern) */
  pace?: () => number
}

function run(sims: Sim[], steps = STEPS): Record<string, TrackPoint[]> {
  const tracks: Record<string, TrackPoint[]> = {}
  for (const s of sims) tracks[s.boat.label] = [{ ...s.p }]
  for (let i = 1; i < steps; i++) {
    for (const s of sims) {
      const want = s.steer(s.p, i)
      const d = delta(s.p.heading, want)
      let h = norm(s.p.heading + Math.max(-TURN, Math.min(TURN, d)))
      const tack = tackOf(s.boat.heading)
      if (s.boat.type === 'sail' && tack !== 'none') h = sailable(h, tack)
      const v = dir(h)
      const sp = s.pace?.() ?? s.speed
      s.p = { x: s.p.x + v.x * sp, y: s.p.y + v.y * sp, heading: h }
      tracks[s.boat.label].push({ ...s.p })
    }
  }
  return tracks
}

const start = (b: RowBoat): TrackPoint => ({ x: b.x, y: b.y, heading: b.heading })

export function avoidingAction(c: Pick<RowCase, 'kind' | 'scenario' | 'answer'>): Avoidance {
  const wind = c.scenario.wind ?? 0
  if (!wind) return plain(c)
  // a scene drawn with the wind from another side is planned with the wind from the top, then turned back (#372)
  const upright = plain({ ...c, scenario: { ...c.scenario, wind: 0, boats: c.scenario.boats.map(b => turn(b, -wind)) } })
  return { movers: upright.movers, tracks: Object.fromEntries(Object.entries(upright.tracks).map(([k, t]) => [k, t.map(p => turn(p, wind))])) }
}

function plain(c: Pick<RowCase, 'kind' | 'scenario' | 'answer'>): Avoidance {
  const [b0, b1] = c.scenario.boats
  const V = 1.8

  if (c.answer === 'both') {
    // Rule 14: each alters to starboard, opens out to the side, then comes back to its course; they pass port to port
    const sims = [b0, b1].map(b => {
      const o = start(b)
      const right = dir(b.heading + 90)
      return {
        boat: b,
        p: o,
        speed: V,
        steer: (self: TrackPoint) => {
          const off = (self.x - o.x) * right.x + (self.y - o.y) * right.y
          return off < CLEAR / 2 + 6 ? b.heading + 35 : b.heading
        },
      }
    })
    return { tracks: run(sims), movers: [b0.label, b1.label] }
  }

  const giveWay = c.answer === b0.label ? b0 : b1
  const standOn = giveWay === b0 ? b1 : b0
  const s0 = start(standOn)
  const holdCourse: Sim = { boat: standOn, p: s0, speed: c.kind === 'overtaking' ? V * 0.55 : V, steer: () => standOn.heading }

  if (c.kind === 'overtaking') {
    // Rule 13: swing out to one side, pass at a safe distance, keep clear until past and clear ahead
    const g0 = start(giveWay)
    const side = dir(giveWay.heading + 90)
    const sideOf = (p: { x: number; y: number }) => (p.x - s0.x) * side.x + (p.y - s0.y) * side.y
    // pass on the side it is already on (starboard if dead astern), unless a sailboat can't sail that way
    const tack = tackOf(giveWay.heading)
    const canSail = (h: number) => giveWay.type !== 'sail' || tack === 'none' || sailable(h, tack) === norm(h)
    let sign = sideOf(g0) < -1 ? -1 : 1
    if (!canSail(giveWay.heading + sign * 30)) sign = -sign
    const sims: Sim[] = [
      holdCourse,
      {
        boat: giveWay,
        p: g0,
        speed: V * 1.35,
        steer: self => {
          const off = sign * sideOf(self)
          return off < CLEAR + 8 ? giveWay.heading + sign * 30 : giveWay.heading
        },
      },
    ]
    return { tracks: run(sims, 130), movers: [giveWay.label] }
  }

  // boats on reciprocal courses (a power boat and a sailboat, or two sailboats on opposite tacks, meeting bow to bow):
  // the give-way boat steps aside, to starboard if it can sail that way, until it is clear, then resumes its course
  if (Math.abs(delta(giveWay.heading, standOn.heading + 180)) < 20) {
    const g0 = start(giveWay)
    const tack = tackOf(giveWay.heading)
    const canSail = (h: number) => giveWay.type !== 'sail' || tack === 'none' || sailable(h, tack) === norm(h)
    const sign = canSail(giveWay.heading + 55) ? 1 : -1
    const side = dir(giveWay.heading + sign * 90)
    const sims: Sim[] = [
      holdCourse,
      { boat: giveWay, p: g0, speed: V, steer: self => (((self.x - g0.x) * side.x + (self.y - g0.y) * side.y) < CLEAR + 8 ? giveWay.heading + sign * 55 : giveWay.heading) },
    ]
    return { tracks: run(sims, 150), movers: [giveWay.label] }
  }

  // crossing, power/sail, opposite and same tack: alter course (and if need be slow down, Rule 8(e)) early, hold the
  // new heading until coming back to the original course would pass well astern of the stand-on boat, then come back.
  // Plans are tried in order: small turns before big ones, to starboard before port, full speed before slowing. The
  // first plan that keeps a safe distance and crosses astern is the one shown.
  let fallback: { tracks: Record<string, TrackPoint[]>; score: number } | undefined
  for (const f of SPEEDS) {
    for (const k of ALTER) {
      const alt = norm(giveWay.heading + k)
      const tack = tackOf(giveWay.heading)
      if (giveWay.type === 'sail' && tack !== 'none' && sailable(alt, tack) !== alt) continue
      const tracks = plan(giveWay, standOn, alt, f * V, V)
      const g = tracks[giveWay.label]
      const sTrack = tracks[standOn.label]
      const d = closest(g, sTrack).d
      const astern = crossesAstern(g, sTrack)
      if (d >= CLEAR && astern) return { tracks, movers: [giveWay.label] }
      // failing that, the widest pass astern (or, last of all, the widest pass)
      const score = d + (astern ? 1000 : 0)
      if (!fallback || score > fallback.score) fallback = { tracks, score }
    }
  }
  return { tracks: fallback!.tracks, movers: [giveWay.label] }
}

const SPEEDS = [1, 0.6, 0.35, 0.2]
const ALTER = Array.from({ length: 15 }, (_, i) => (i + 2) * 10).flatMap(k => [k, -k]) // ±20° … ±160°
/** centre-to-centre distance kept, in picture units (a boat is about 70 long) */
export const CLEAR = 75
/** how far astern of the stand-on boat the give-way boat should cross its track */
const ASTERN = 60

/** One give-way plan: turn to `alt` at speed `sp`, hold it until resuming the original course is safe, then resume. */
function plan(giveWay: RowBoat, standOn: RowBoat, alt: number, sp: number, V: number) {
  const s: Sim = { boat: standOn, p: start(standOn), speed: V, steer: () => standOn.heading }
  let resumed = false
  const g: Sim = {
    boat: giveWay,
    p: start(giveWay),
    speed: V,
    pace: () => (resumed ? V : sp),
    steer: self => {
      if (!resumed && Math.abs(delta(self.heading, alt)) < 1 && safeToResume(self, giveWay.heading, s.p, V)) resumed = true
      return resumed ? giveWay.heading : alt
    },
  }
  return run([s, g], 150)
}

/** Would holding `heading` at speed V from `g` cross the stand-on boat's track well astern of it, at a safe distance? */
function safeToResume(g: TrackPoint, heading: number, s: TrackPoint, V: number) {
  const sd = dir(s.heading)
  const gd = dir(heading)
  const rel = { x: g.x - s.x, y: g.y - s.y }
  const rv = { x: (gd.x - sd.x) * V, y: (gd.y - sd.y) * V }
  const rv2 = rv.x * rv.x + rv.y * rv.y
  const t = rv2 ? Math.max(0, -(rel.x * rv.x + rel.y * rv.y) / rv2) : 0
  if (Math.hypot(rel.x + rv.x * t, rel.y + rv.y * t) < CLEAR + 5) return false
  const across = sd.x * rel.y - sd.y * rel.x
  const closing = (sd.x * gd.y - sd.y * gd.x) * V
  if (!closing || -across / closing <= 0) return true // already across its track, or not converging on it
  const tc = -across / closing
  const crossAt = (rel.x + gd.x * V * tc) * sd.x + (rel.y + gd.y * V * tc) * sd.y // along its track, from the boat now
  return crossAt < V * tc - ASTERN
}

/**
 * Does track `g` cross the line of track `s` only after the stand-on boat has passed that point (passing astern)? A
 * give-way boat that never crosses must end with the stand-on boat already ahead of it along that line.
 */
export function crossesAstern(g: TrackPoint[], s: TrackPoint[], margin = ASTERN - 20) {
  const s0 = s[0]
  const d = dir(s0.heading)
  const across = (p: TrackPoint) => d.x * (p.y - s0.y) - d.y * (p.x - s0.x)
  const along = (p: TrackPoint) => d.x * (p.x - s0.x) + d.y * (p.y - s0.y)
  for (let i = 1; i < g.length; i++) {
    if (Math.sign(across(g[i])) !== Math.sign(across(g[i - 1]))) return along(g[i]) < along(s[i]) - margin
  }
  const last = g.length - 1
  return along(g[last]) < along(s[last]) - margin
}

/** Closest approach between two tracks: distance and the step it happens at. */
export function closest(a: TrackPoint[], b: TrackPoint[]) {
  let best = { d: Infinity, i: 0 }
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const d = Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y)
    if (d < best.d) best = { d, i }
  }
  return best
}
