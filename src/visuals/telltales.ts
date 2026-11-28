/**
 * Jib telltales for the trim explainer. The jib's sheet angle (degrees off the centreline) is compared with the
 * angle that suits the wind angle; the error decides which telltale near the luff stops streaming.
 *
 * Standard reading:
 * - windward (inside) telltale lifting or fluttering: the sail is under-trimmed for the course, or you are
 *   pinching (too close to the wind). Trim in, or bear away.
 * - leeward (outside) telltale fluttering: the sail is over-trimmed (stalled), or you have borne away too far.
 *   Ease the sheet, or head up.
 * - both streaming aft: trimmed right. When in doubt, let it out: ease until the windward one lifts, then trim
 *   back in a touch.
 */

export type TelltaleState = 'both' | 'windward' | 'leeward' | 'irons'

import { NO_GO } from './sailing'

/** Below this true wind angle the boat is in irons: the whole sail luffs (one table, in sailing.ts). */
export { NO_GO }
const TOL = 4

/** The sheet angle that suits a true wind angle (degrees off the bow, NO_GO–150). */
export function idealSheet(twa: number) {
  return Math.max(8, Math.min(78, (twa - 24) * 0.55))
}

export function telltales(twa: number, sheet: number): TelltaleState {
  if (twa < NO_GO) return 'irons'
  const e = sheet - idealSheet(twa)
  if (e > TOL) return 'windward'
  if (e < -TOL) return 'leeward'
  return 'both'
}

/** Angle the wind meets the luff at, for the drawing: about 15° when trimmed right. */
export function attack(twa: number, sheet: number) {
  if (twa < NO_GO) return -10
  return Math.max(-14, Math.min(42, 15 - (sheet - idealSheet(twa))))
}

export const ADVICE: Record<TelltaleState, string> = {
  windward: 'Windward (inside) telltale lifting: the sail is too far out for your course, or you’re pinching. Trim in, or bear away.',
  leeward: 'Leeward (outside) telltale fluttering: the sail is stalled, trimmed in too far for your course. Ease the sheet, or head up.',
  both: 'Both telltales streaming aft: trimmed right. When in doubt, let it out: ease until the windward one just lifts, then trim back in a touch.',
  irons: 'Too close to the wind: you’re in the no-go zone and the whole sail is luffing. Bear away until it fills.',
}
