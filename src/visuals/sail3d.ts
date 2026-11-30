import { relWind, sailSet, trim, twa } from './sailing'

/**
 * The 3D points-of-sail boat (#433): pure geometry, no three.js, so it is unit-tested in node.
 *
 * The boom and jib angles come straight from `trim()` in sailing.ts (the same numbers the dial and TopBoat use), and
 * so do the no-go zone and the tack. Nothing here holds a second copy of the bands.
 *
 * The heel is illustrative only, not to scale and not a number the app shows. It follows what the lessons say: the
 * wind pushes sideways on the sails and hull (Wind and the boat), the boat leans away from it, to leeward, the side
 * the boom is on; with the sails flapping in irons there is no drive and she sits upright. The lean is greatest from
 * close-hauled to a beam reach and dies away as the wind comes round behind, so it is slight on a run.
 *
 * Boat axes: x to starboard, y up (0 at the waterline), z aft (the bow points along −z).
 */

export interface P3 {
  x: number
  y: number
  z: number
}

const rad = (d: number) => (d * Math.PI) / 180

/** The boat's size, in scene units (roughly metres for a small cruiser). */
export const BOAT = {
  length: 9,
  beam: 3,
  freeboard: 0.9,
  /** below the waterline, at the deepest part of the hull */
  draft: 0.55,
  keel: { depth: 1.5, chord: 1.4, z: -0.4 },
  mast: { z: -0.9, height: 11 },
  boom: { height: 1.7, length: 4 },
  /** the jib's tack, near the bow, and how far aft its clew sits from it */
  jib: { tackZ: -4.1, foot: 3, headFrac: 0.84 },
} as const

/** The heaviest lean the picture draws, in radians. Illustrative, never shown as a number. */
export const MAX_HEEL = rad(22)

/** How much of the full lean the boat shows at this heading: 0 upright (in irons), 1 the most it leans. */
export function heelShare(heading: number): number {
  if (trim(heading).luffing) return 0
  const a = twa(heading)
  // full from close-hauled to a close reach, easing through the beam reach and the broad reach to almost none on a run
  const c = Math.cos(rad(Math.max(0, a - 60) * 0.75))
  return Math.max(0, c * c)
}

export interface Rig {
  /** boom angle about the mast, radians: + swings it to starboard, − to port, 0 on the centreline */
  boom: number
  /** jib clew angle about its tack, radians, same sense */
  jib: number
  /** roll, radians: + heels to starboard (mast top over to starboard), − to port */
  heel: number
  luffing: boolean
  /** which way the boom is out: +1 starboard, −1 port (as in trim()) */
  side: number
}

/**
 * Where the sails sit and how far she heels, for a heading (degrees, wind from 0°). The boom goes to leeward and the
 * jib with it; wing on wing (on a run) sets the jib on the other side. The angles are sailSet()'s, as TopBoat draws them.
 */
export function rigFor(heading: number, wingOnWing = false): Rig {
  const t = trim(heading)
  const set = sailSet(t, wingOnWing)
  const boom = t.luffing ? 0 : rad(set.boom)
  const jib = t.luffing ? 0 : rad(set.jib)
  return { boom, jib, heel: t.side * heelShare(heading) * MAX_HEEL, luffing: t.luffing, side: t.side }
}

/** Unit vector, in boat axes, from the boat towards where the wind comes from (level). */
export function windFrom(heading: number): P3 {
  const r = rad(relWind(heading))
  return { x: Math.sin(r), y: 0, z: -Math.cos(r) }
}

/**
 * Where the 3D wind arrow lies on the water, and its yaw (radians about the vertical; 0 points it along +z, aft):
 * abeam on the windward side, away from the sails, so it never hides behind them or the boat, even with the wind dead
 * ahead or dead astern; shifted fore or aft towards where the wind comes from; pointing the way the wind blows. Head to
 * wind or dead downwind, the windward side is taken as the one opposite the boom.
 */
export function windArrowAt(heading: number, abeam = 6, foreAft = 2): { x: number; z: number; yaw: number } {
  const f = windFrom(heading)
  const windward = Math.abs(f.x) > 1e-6 ? Math.sign(f.x) : -trim(heading).side
  return { x: windward * abeam, z: f.z * foreAft, yaw: Math.atan2(-f.x, -f.z) }
}

const add = (a: P3, b: P3, k = 1): P3 => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k })
const lerp = (a: P3, b: P3, t: number): P3 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t })
const dist = (a: P3, b: P3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

export const GOOSENECK: P3 = { x: 0, y: BOAT.freeboard + BOAT.boom.height, z: BOAT.mast.z }
export const MASTHEAD: P3 = { x: 0, y: BOAT.freeboard + BOAT.mast.height, z: BOAT.mast.z }
export const JIB_TACK: P3 = { x: 0, y: BOAT.freeboard + 0.15, z: BOAT.jib.tackZ }
/** the forestay runs from the stem to this point on the mast */
export const HOUNDS: P3 = { x: 0, y: BOAT.freeboard + BOAT.mast.height * 0.88, z: BOAT.mast.z }
export const JIB_HEAD: P3 = lerp(JIB_TACK, HOUNDS, BOAT.jib.headFrac)

/** The end of the boom, for a boom angle. */
export function boomEnd(boom: number): P3 {
  return add(GOOSENECK, { x: Math.sin(boom) * BOAT.boom.length, y: 0, z: Math.cos(boom) * BOAT.boom.length })
}

/** The jib's clew, for a jib angle: aft of the tack and a little up, swung out to the side. */
export function jibClew(jib: number): P3 {
  return add(JIB_TACK, { x: Math.sin(jib) * BOAT.jib.foot, y: 0.5, z: Math.cos(jib) * BOAT.jib.foot })
}

export interface SailCorners {
  tack: P3
  head: P3
  clew: P3
}

export interface MeshArrays {
  positions: Float32Array
  indices: Uint32Array
}

/**
 * Which way a sail's belly bulges: level and square to its foot, on the side the wind blows towards (downwind of the
 * sail). When the foot lies along the wind (luffing), towards `side`.
 */
export function bellyDir(c: SailCorners, windTowards: P3, side: number): P3 {
  const fx = c.clew.x - c.tack.x
  const fz = c.clew.z - c.tack.z
  const l = Math.hypot(fx, fz) || 1
  let n: P3 = { x: fz / l, y: 0, z: -fx / l }
  const d = n.x * windTowards.x + n.z * windTowards.z
  if (d < -0.05 || (Math.abs(d) <= 0.05 && n.x * side < 0)) n = { x: -n.x, y: 0, z: -n.z }
  return n
}

export const SAIL_U = 10
export const SAIL_V = 12

/**
 * A sail as a grid of points between its luff (tack → head) and leech (clew → head), bellied by `camber` (a share of
 * the chord) along `belly`. A luffing sail has almost no belly and a ripple that runs aft with `phase` (0–1).
 */
export function sailArrays(c: SailCorners, belly: P3, camber: number, luffing: boolean, phase = 0): MeshArrays {
  const positions = new Float32Array((SAIL_U + 1) * (SAIL_V + 1) * 3)
  let p = 0
  for (let j = 0; j <= SAIL_V; j++) {
    const v = j / SAIL_V
    const luff = lerp(c.tack, c.head, v)
    const leech = lerp(c.clew, c.head, v)
    const chord = dist(luff, leech)
    for (let i = 0; i <= SAIL_U; i++) {
      const u = i / SAIL_U
      let off = camber * chord * 4 * u * (1 - u)
      if (luffing) off += 0.07 * chord * u * Math.sin(2 * Math.PI * (2.2 * u + 1.3 * v - phase))
      const q = add(lerp(luff, leech, u), belly, off)
      positions[p++] = q.x
      positions[p++] = q.y
      positions[p++] = q.z
    }
  }
  return { positions, indices: gridIndices(SAIL_U, SAIL_V) }
}

function gridIndices(nu: number, nv: number) {
  const idx = new Uint32Array(nu * nv * 6)
  let k = 0
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i
      const b = a + 1
      const c = a + nu + 1
      const d = c + 1
      idx.set([a, c, b, b, c, d], k)
      k += 6
    }
  return idx
}

const STATIONS = 24
const AROUND = 14

/** Half-beam at a station, t from 0 (bow) to 1 (stern): a fine bow, fullest a little aft of midships, a wide transom. */
export function halfBeam(t: number): number {
  const b = BOAT.beam / 2
  if (t <= 0.6) return b * (1 - ((0.6 - t) / 0.6) ** 2)
  return b * (1 - 0.18 * ((t - 0.6) / 0.4) ** 2)
}

/**
 * The hull: U-shaped sections from the bow to the transom, closed by a flat deck and a transom. Faces are not wound
 * consistently, so draw it double-sided.
 */
export function hullArrays(): MeshArrays {
  const { length, freeboard, draft } = BOAT
  const ring = AROUND + 1
  const pos: number[] = []
  const idx: number[] = []
  for (let s = 0; s <= STATIONS; s++) {
    const t = s / STATIONS
    const z = -length / 2 + t * length
    const b = halfBeam(t)
    // the bottom rises towards the bow and a little at the stern
    const d = draft * Math.min(1, t / 0.45) * (1 - 0.4 * Math.max(0, (t - 0.7) / 0.3))
    const sheer = freeboard + 0.25 * (1 - t) ** 2
    for (let k = 0; k < ring; k++) {
      const a = (k / AROUND) * Math.PI
      pos.push(b * Math.cos(a), sheer - (sheer + d) * Math.sin(a), z)
    }
  }
  for (let s = 0; s < STATIONS; s++)
    for (let k = 0; k < AROUND; k++) {
      const a = s * ring + k
      const c = a + ring
      idx.push(a, c, a + 1, a + 1, c, c + 1)
    }
  // deck: join the two sheer points of each station
  for (let s = 0; s < STATIONS; s++) {
    const a = s * ring
    const c = a + ring
    idx.push(a, a + AROUND, c, c, a + AROUND, c + AROUND)
  }
  // transom: a fan from its first point
  const last = STATIONS * ring
  for (let k = 1; k < AROUND; k++) idx.push(last, last + k, last + k + 1)
  return { positions: new Float32Array(pos), indices: new Uint32Array(idx) }
}

/** Ease `cur` towards `target` over about a third of a second; snaps when close. */
export function approach(cur: number, target: number, dt: number): number {
  const d = target - cur
  if (Math.abs(d) < 1e-3) return target
  return cur + d * Math.min(1, dt * 6)
}
