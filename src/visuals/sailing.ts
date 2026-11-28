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

export function pointOfSail(heading: number) {
  const a = twa(heading)
  if (a < 40) return 'In irons (no-go zone)'
  if (a < 56) return 'Close-hauled'
  if (a < 80) return 'Close reach'
  if (a <= 100) return 'Beam reach'
  if (a < 160) return 'Broad reach'
  return 'Running'
}

export const POINTS = ['Close-hauled', 'Close reach', 'Beam reach', 'Broad reach', 'Running'] as const

/** Representative headings for each point of sail on each tack (for quiz generation). */
export function headingFor(point: (typeof POINTS)[number], tack: 'port' | 'starboard') {
  const base = { 'Close-hauled': 46, 'Close reach': 66, 'Beam reach': 90, 'Broad reach': 132, Running: 172 }[point]
  const jitter = point === 'Running' ? 0 : Math.round((Math.random() - 0.5) * 8)
  const a = base + jitter
  // starboard tack: wind on starboard side → heading to the west of the wind (e.g. 315 for close-hauled)
  return tack === 'starboard' ? norm(-a) : norm(a)
}

/** Boom angle off centreline (deg) and side (+1 starboard / −1 port) */
export function trim(heading: number) {
  const a = twa(heading)
  const side = tackOf(heading) === 'starboard' ? -1 : 1 // boom to leeward
  if (a < 40) return { angle: 0, side, luffing: true }
  const angle = Math.max(8, Math.min(82, (a - 30) * 0.58))
  return { angle, side, luffing: false }
}
