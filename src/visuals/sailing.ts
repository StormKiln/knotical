/** Wind always blows FROM north (0°) in our diagrams. Headings are degrees clockwise from north. */
export const norm = (a: number) => ((a % 360) + 360) % 360

/** Relative bearing of the wind source measured clockwise from the bow. */
export const relWind = (heading: number) => norm(0 - heading)

/** True wind angle off the bow, 0–180. */
export const twa = (heading: number) => {
  const r = relWind(heading)
  return r > 180 ? 360 - r : r
}

export type Tack = 'starboard' | 'port' | 'none'
export function tackOf(heading: number): Tack {
  const r = relWind(heading)
  if (r === 0 || r === 180) return 'none'
  return r < 180 ? 'starboard' : 'port'
}

/**
 * Half-width of the no-go zone, degrees either side of the wind. The Section I Part E deck (slide 14) gives the
 * no-sail zone as about a quarter of the sailing circle, roughly 90° in all, so about 45° each side.
 */
export const NO_GO = 45

export type PointName = 'In irons (no-go zone)' | 'Close-hauled' | 'Close reach' | 'Beam reach' | 'Broad reach' | 'Running'

/**
 * The one table of point-of-sail bands, by true wind angle off the bow. `pointOfSail()`, the dial's sectors and its
 * readout all read it. `to` is exclusive except for the beam reach, which keeps 100° (as the deck's 80–100° does).
 * `range` is the deck's approximate band (Section I Part E, slides 14, 16, 18–21), for display.
 */
export const BANDS: readonly { name: PointName; short: string; from: number; to: number; range: string }[] = [
  { name: 'In irons (no-go zone)', short: 'No-go zone', from: 0, to: NO_GO, range: 'within about 45° of the wind' },
  { name: 'Close-hauled', short: 'Close-hauled', from: NO_GO, to: 50, range: 'as close as it will sail, from the no-go zone edge to about 50° off the wind' },
  { name: 'Close reach', short: 'Close reach', from: 50, to: 80, range: 'roughly 50–80° off the wind' },
  { name: 'Beam reach', short: 'Beam reach', from: 80, to: 100, range: 'roughly 80–100° off the wind' },
  { name: 'Broad reach', short: 'Broad reach', from: 100, to: 160, range: 'roughly 100–160° off the wind' },
  { name: 'Running', short: 'Run', from: 160, to: 180, range: 'roughly 160–180°, wind over the stern' },
]

export function bandOf(heading: number) {
  const a = twa(heading)
  return BANDS.find(b => (b.name === 'Beam reach' ? a <= b.to : a < b.to)) ?? BANDS[BANDS.length - 1]
}

export function pointOfSail(heading: number): PointName {
  return bandOf(heading).name
}

export const POINTS = ['Close-hauled', 'Close reach', 'Beam reach', 'Broad reach', 'Running'] as const

/** Typical wind angle and how far it may wander for generated pictures, kept well inside each band. */
export const TYPICAL: Record<(typeof POINTS)[number], [base: number, spread: number]> = {
  'Close-hauled': [47, 1],
  'Close reach': [65, 6],
  'Beam reach': [90, 4],
  'Broad reach': [132, 12],
  Running: [172, 0],
}

/** Representative headings for each point of sail on each tack (for quiz generation). */
export function headingFor(point: (typeof POINTS)[number], tack: 'port' | 'starboard') {
  const [base, spread] = TYPICAL[point]
  const a = base + Math.round((Math.random() * 2 - 1) * spread)
  // starboard tack: wind on starboard side → heading to the west of the wind (e.g. 315 for close-hauled)
  return tack === 'starboard' ? norm(-a) : norm(a)
}

/** Boom angle off centreline (deg) and side (+1 starboard / −1 port) */
export function trim(heading: number) {
  const a = twa(heading)
  const side = tackOf(heading) === 'starboard' ? -1 : 1 // boom to leeward
  if (a < NO_GO) return { angle: 0, side, luffing: true }
  const angle = Math.max(8, Math.min(82, (a - 30) * 0.58))
  return { angle, side, luffing: false }
}

/**
 * Where the boom and jib sit, degrees off the centreline (+ towards starboard), for a trim: the boom to leeward and
 * the jib a little inside it on the same side, or out on the other side wing on wing. TopBoat and the 3D boat (#433)
 * both draw from this.
 */
export function sailSet(t: { angle: number; side: number }, wingOnWing = false) {
  const boom = t.side * t.angle
  const jibSide = wingOnWing ? -t.side : t.side
  const jib = wingOnWing ? jibSide * t.angle * 0.95 : boom * 0.75
  return { boom, jib, jibSide }
}
