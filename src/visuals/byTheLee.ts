import { norm, relWind } from './sailing'

/**
 * Sailing by the lee (Section I Part F, slides 17–21). Wind from 0° as in every diagram; the boat runs roughly
 * south with the boom out to one side. `boomSide`: +1 boom out to starboard, −1 to port.
 */

/**
 * How far (degrees) the wind has moved past dead astern onto the boom's side. Negative: the wind is on the side
 * opposite the boom, as it should be. Positive: sailing by the lee.
 */
export function leeAngle(heading: number, boomSide: 1 | -1) {
  const r = relWind(norm(heading)) // 180 = dead astern; above 180 the wind is over the port side
  return -(r - 180) * boomSide
}

export type LeeZone = 'safe' | 'dead' | 'bylee'

/** Dead downwind is a narrow band either side of the stern; past it on the boom side you're by the lee. */
export const DEAD_BAND = 6

export function leeZone(lee: number): LeeZone {
  if (lee <= -DEAD_BAND) return 'safe'
  if (lee < DEAD_BAND) return 'dead'
  return 'bylee'
}

/** Past this the wind is well behind the main and it comes across at once. */
export const GYBE_AT = 22
/** Seconds by the lee before a wave lets the wind get behind the main anyway. */
export const GYBE_AFTER = 2.4

export function gybes(lee: number, secondsByTheLee: number) {
  return lee >= GYBE_AT || (leeZone(lee) === 'bylee' && secondsByTheLee >= GYBE_AFTER)
}

/**
 * The fix: tiller towards the boom. Tiller to starboard (+1) turns the bow to port (heading decreases), which, with
 * the boom to starboard, swings the stern back under the wind and puts the wind on the side opposite the boom.
 */
export const fixTiller = (boomSide: 1 | -1) => boomSide

/** Heading change per second for a tiller position −1…1 (+ is tiller to starboard, which turns the bow to port). */
export const TURN_RATE = 26
export const turn = (tiller: number) => -tiller * TURN_RATE

export const ZONE_TEXT: Record<LeeZone, string> = {
  safe: 'Safe run: the wind is on the side opposite the boom.',
  dead: 'Dead downwind: the wind is right behind you. Watch your course.',
  bylee: 'By the lee: the wind is on the boom side. Move the tiller towards the boom!',
}
