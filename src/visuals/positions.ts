import { rudderTurn } from './underPower'
import { norm } from './sailing'

/**
 * Positions relative to the boat (Section I Part A slides 8–11), for the positions drill. The boat is seen from
 * above, centred on (0, 0), bow up: the hull runs from y = -BOW to y = +BOW and is HALF_BEAM wide each side.
 *
 * On board: forward (towards the bow), amidships (the middle, about the mast and shrouds), aft (towards the stern).
 * In the water: ahead (in front), astern (behind), abeam (out to the side, at right angles), port or starboard.
 */
export const BOW = 96
export const HALF_BEAM = 34
/** on board, the amidships band reaches this far either side of the middle */
export const MID = 26

export type Where = 'ahead' | 'astern' | 'abeam' | 'forward' | 'amidships' | 'aft'
export type Side = 'port' | 'starboard'
export interface Position {
  where: Where
  /** for abeam (and on-board spots off the centreline): which side */
  side?: Side
}

/** Is (x, y) on board: inside the hull outline (an ellipse is close enough for a drill)? */
export const onBoard = (x: number, y: number) => (x / HALF_BEAM) ** 2 + (y / BOW) ** 2 <= 1

/**
 * Name the position of (x, y), or null when it is between two names (off the bow or quarter, where the course's
 * terms don't give a single answer). In the water, the bearing from the middle of the boat decides: within 25° of
 * the bow is ahead, within 25° of the stern astern, and 65°–115° either side abeam.
 */
export function classify(x: number, y: number): Position | null {
  if (onBoard(x, y)) {
    const where: Where = y < -MID ? 'forward' : y > MID ? 'aft' : 'amidships'
    return { where, ...(Math.abs(x) > 8 ? { side: x < 0 ? 'port' : ('starboard' as Side) } : {}) }
  }
  const b = norm((Math.atan2(x, -y) * 180) / Math.PI)
  if (b <= 25 || b >= 335) return { where: 'ahead' }
  if (b >= 155 && b <= 205) return { where: 'astern' }
  if (b >= 65 && b <= 115) return { where: 'abeam', side: 'starboard' }
  if (b >= 245 && b <= 295) return { where: 'abeam', side: 'port' }
  return null
}

/** Display name of a position, as the drill's answer buttons read. */
export const positionName = (p: Position) => (p.where === 'abeam' ? `Abeam to ${p.side}` : p.where[0].toUpperCase() + p.where.slice(1))

/** The answers the "name it" drill offers. */
export const ANSWERS: Position[] = [{ where: 'ahead' }, { where: 'forward' }, { where: 'amidships' }, { where: 'aft' }, { where: 'astern' }, { where: 'abeam', side: 'port' }, { where: 'abeam', side: 'starboard' }]

/** Does a spot's position count as the answer? On board the side doesn't matter unless the answer names one. */
export function matches(spot: Position | null, answer: Position) {
  if (!spot || spot.where !== answer.where) return false
  return spot.where === 'abeam' ? spot.side === answer.side : !answer.side || spot.side === answer.side
}

export const IN_WATER: Where[] = ['ahead', 'astern', 'abeam']
export const isInWater = (w: Where) => IN_WATER.includes(w)

/** A representative spot for each position (and side), for drawing an object there. */
export function spotFor(p: Position, jitter = () => 0): { x: number; y: number } {
  const s = p.side === 'port' ? -1 : 1
  switch (p.where) {
    case 'ahead':
      return { x: jitter() * 30, y: -BOW - 46 - Math.abs(jitter()) * 20 }
    case 'astern':
      return { x: jitter() * 30, y: BOW + 46 + Math.abs(jitter()) * 20 }
    case 'abeam':
      return { x: s * (HALF_BEAM + 70 + Math.abs(jitter()) * 30), y: jitter() * 18 }
    case 'forward':
      return { x: (p.side ? s * 12 : 0) + jitter() * 4, y: -60 + jitter() * 8 }
    case 'amidships':
      return { x: (p.side ? s * 16 : 0) + jitter() * 4, y: jitter() * 10 }
    case 'aft':
      return { x: (p.side ? s * 14 : 0) + jitter() * 4, y: 60 + jitter() * 8 }
  }
}

/**
 * Which way the bow turns, going ahead, for a tiller or wheel moved to one side (-1 port … +1 starboard).
 * It uses the same rudder rule as the under-power sandbox: a tiller swings the blade the other way, so the bow
 * turns away from the tiller; a wheel is geared so the bow turns the way you turn the wheel.
 */
export function bowTurns(control: 'tiller' | 'wheel', to: number): Side | null {
  const tiller = control === 'tiller' ? to : -to
  const r = rudderTurn(36, { gear: 0, tiller, prop: 'rh' })
  if (Math.abs(r) < 1e-9) return null
  return r > 0 ? 'starboard' : 'port'
}

/** The side of a boat you see from relative bearing `aspect` (degrees clockwise from its bow), or null dead ahead/astern. */
export function sideSeen(aspect: number): Side | null {
  const a = norm(aspect)
  if (a > 10 && a < 170) return 'starboard'
  if (a > 190 && a < 350) return 'port'
  return null
}
