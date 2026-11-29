/**
 * Range (leading-line) geometry, as seen from a boat heading up the line towards the marks (#238).
 *
 * Frame: the leading line runs straight ahead (+y). `offset` is the boat's sideways distance from the line in metres,
 * negative to the left of it and positive to the right (looking towards the marks). The front mark is `front` metres
 * ahead along the line and the rear mark `rear` metres ahead, with rear > front. Bearings are degrees relative to
 * the line's direction, positive to the right.
 *
 * Nothing here is a memorised rule: off the line, the nearer (front) mark swings further across your view than the
 * farther (rear) one, so the rear appears displaced towards your own side of the line. You steer towards the side
 * the front mark appears on until the rear sits directly above it.
 */

export type Steer = 'left' | 'right' | 'hold'

export interface RangeMarks {
  /** metres from the boat to the front mark, along the line */
  front: number
  /** metres to the rear mark; farther than the front */
  rear: number
  /** heights of the boards (or lights) above the water, metres; the rear is higher */
  frontHeight: number
  rearHeight: number
}

/** A typical harbour range: front 400 m ahead and 6 m up, rear 800 m ahead and 18 m up. */
export const RANGE: RangeMarks = { front: 400, rear: 800, frontHeight: 6, rearHeight: 18 }

/** Within this many degrees of apparent gap the marks look lined up: hold your course. */
export const ON_RANGE_DEG = 0.15

export interface RangeView {
  /** bearing of each mark from the boat, degrees right of the line's direction */
  frontBearing: number
  rearBearing: number
  /** rear bearing minus front bearing: negative when the rear appears to the left of the front */
  gap: number
  /** how high each mark appears above the water, degrees */
  frontElev: number
  rearElev: number
  /** which side of the line the boat is on */
  side: 'left' | 'right' | 'on'
  steer: Steer
}

const deg = (r: number) => (r * 180) / Math.PI

export function rangeView(offset: number, marks: RangeMarks = RANGE): RangeView {
  const { front, rear, frontHeight, rearHeight } = marks
  if (!(front > 0 && rear > front)) throw new Error('rangeView: need 0 < front < rear')
  const frontBearing = deg(Math.atan2(-offset, front))
  const rearBearing = deg(Math.atan2(-offset, rear))
  const gap = rearBearing - frontBearing
  const lined = Math.abs(gap) < ON_RANGE_DEG
  // steer towards the front mark's side: the rear then swings back over it
  const steer: Steer = lined ? 'hold' : gap < 0 ? 'right' : 'left'
  return {
    frontBearing,
    rearBearing,
    gap,
    frontElev: deg(Math.atan2(frontHeight, front)),
    rearElev: deg(Math.atan2(rearHeight, rear)),
    side: offset === 0 ? 'on' : offset < 0 ? 'left' : 'right',
    steer,
  }
}

/** A plain-English caption for an offset, e.g. "20 m left of the line: steer right". */
export function rangeCaption(offset: number, marks: RangeMarks = RANGE): string {
  const v = rangeView(offset, marks)
  if (v.steer === 'hold') return 'On the range: hold your course'
  return `${Math.abs(Math.round(offset))} m ${v.side} of the line: steer ${v.steer}`
}
