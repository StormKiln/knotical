/** Geometry and wording for the rig explorer: turnbuckle, gooseneck, vang and topping lift (Part B slides 8, 9, 16). */

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/** How far the middle of the mast bows sideways, in diagram units: straight when the shrouds are tight. */
export const mastBow = (tension: number) => Math.round((1 - clamp01(tension)) * 26)

/** How much a shroud sags between its ends, in diagram units. */
export const shroudSag = (tension: number) => Math.round((1 - clamp01(tension)) * 18)

/** The visible thread showing between the turnbuckle body and its studs: it closes as the body is turned to tighten. */
export const threadGap = (tension: number) => Math.round((1 - clamp01(tension)) * 14)

export function tensionWords(tension: number): string {
  const t = clamp01(tension)
  if (t < 0.2) return 'Slack: the shrouds sag and the mast bows sideways, so it is not held up properly.'
  if (t < 0.7) return 'Part-tight: the mast is straighter, but the shrouds still have some play.'
  return 'Tight: the shrouds are taut and the mast stands straight, held in line.'
}

/** Where the aft end of a boom of the given length sits, measured from the gooseneck, for a swing angle in degrees (0 = straight aft). */
export function swingEnd(angleDeg: number, length: number) {
  const a = (angleDeg * Math.PI) / 180
  return { x: Math.round(length * Math.cos(a)), y: Math.round(length * Math.sin(a)) }
}

export function swingWords(angleDeg: number): string {
  const a = Math.round(angleDeg)
  if (Math.abs(a) < 4) return 'Boom along the centreline: the sail is sheeted hard in.'
  return `Boom out ${Math.abs(a)}° to ${a > 0 ? 'starboard' : 'port'}: the gooseneck lets it pivot from side to side.`
}

export function liftWords(deg: number): string {
  const a = Math.round(deg)
  if (a > 3) return `Boom end lifted ${a}°: the gooseneck also lets it pivot up and down.`
  if (a < -3) return `Boom end dropped ${Math.abs(a)}°: the same hinge lets it tilt down.`
  return 'Boom level.'
}

export interface BoomState {
  /** boom angle above horizontal at the aft end, in degrees (negative = drooping) */
  deg: number
  /** 0 = leech tight, 1 = leech twisted open at the top */
  twist: number
  vangTaut: boolean
  liftTaut: boolean
}

/**
 * The boom with the main up: the wind lifts the boom end when the sheet is eased, and the vang pulls it down, which
 * flattens the sail and closes the leech. With the main down the topping lift holds the end up, or the boom drops.
 */
export function boomState(sailUp: boolean, vang: number, liftHeld: boolean): BoomState {
  const v = clamp01(vang)
  if (sailUp) return { deg: Math.round(14 * (1 - v)), twist: 1 - v, vangTaut: v > 0.05, liftTaut: false }
  return { deg: liftHeld ? 3 : -12, twist: 0, vangTaut: false, liftTaut: liftHeld }
}

export function boomWords(sailUp: boolean, vang: number, liftHeld: boolean): string {
  if (sailUp) {
    return clamp01(vang) > 0.6
      ? 'Vang tight: it pulls the boom down, which flattens the main and keeps the leech closed. The topping lift is slack, since the sail is holding the boom.'
      : clamp01(vang) > 0.05
        ? 'Vang part-on: the boom end still rides up a little and the top of the leech twists open.'
        : 'Vang off: with the sheet eased the boom end lifts and the leech twists open. The topping lift is slack.'
  }
  return liftHeld
    ? 'Main down: the topping lift carries the weight of the boom end, so it stays up and clear of the cockpit.'
    : 'Main down and the topping lift eased: nothing holds the boom end up, so it drops. Take up the topping lift first.'
}
