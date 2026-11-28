/**
 * A scripted narrow-channel scene (Rules 9 and 13): a buoyed channel running up the picture, a ship that can only
 * navigate inside it coming down on its starboard side, a small powerboat going up on the other side (port to
 * port), a faster boat overtaking it, and a sailboat that waits outside the channel and crosses astern of the ship
 * once it has passed. `channelAt(t)` gives every boat's position for t in 0..1; the tests check the rules hold.
 */

export interface SceneBoat {
  id: 'ship' | 'slow' | 'fast' | 'sail'
  label: string
  type: 'ship' | 'power' | 'sail'
  x: number
  y: number
  heading: number
}

export const CHANNEL = { left: 130, right: 270, top: 0, bottom: 300 }
export const CHANNEL_MID = (CHANNEL.left + CHANNEL.right) / 2
/** half the ship's length, picture units */
export const SHIP_HALF = 55

const smooth = (a: number, b: number, t: number) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

/** When the sailboat starts across: once the ship's stern is well past it. */
export const CROSS_AT = 0.72
const SAIL_Y = 150

export function channelAt(t: number): SceneBoat[] {
  const shipY = -60 + 420 * t
  const slowY = 330 - 360 * t
  const fastY = 400 - 700 * t
  // the faster boat moves out to the slower boat's port side while it passes, then back to the starboard side
  const fastX = 235 - 40 * (smooth(0.04, 0.12, t) - smooth(0.3, 0.38, t))
  const fastHeading = t > 0.04 && t < 0.12 ? 340 : t > 0.3 && t < 0.38 ? 20 : 0
  const sailX = t < CROSS_AT ? 335 : 335 - 300 * ((t - CROSS_AT) / (1 - CROSS_AT))
  return [
    { id: 'ship', label: 'Ship', type: 'ship', x: 165, y: shipY, heading: 180 },
    { id: 'slow', label: 'A', type: 'power', x: 235, y: slowY, heading: 0 },
    { id: 'fast', label: 'B', type: 'power', x: fastX, y: fastY, heading: fastHeading },
    { id: 'sail', label: 'S', type: 'sail', x: sailX, y: SAIL_Y, heading: t < CROSS_AT ? 300 : 270 },
  ]
}

export interface ChannelStep {
  from: number
  title: string
  text: string
}

/** What the scene shows, in order; each step starts at `from`. */
export const CHANNEL_STEPS: ChannelStep[] = [
  { from: 0, title: 'Overtaking (Rule 13)', text: 'B is faster and comes up from astern of A, so B is overtaking and keeps clear until it is past and clear. A holds its course and speed.' },
  { from: 0.42, title: 'Keep to starboard (Rule 9(a))', text: 'In a narrow channel each vessel keeps to the starboard side, so the ship and A pass port to port.' },
  { from: 0.5, title: 'Don’t impede (Rule 9(b))', text: 'The ship can only navigate inside the channel. A sailboat, or any vessel under 20 m, must not impede it: S waits outside the buoys.' },
  { from: CROSS_AT, title: 'Crossing (Rule 9(d))', text: 'S crosses only once it won’t impede the ship: astern of it, at right angles, without delay.' },
]

export const stepAt = (t: number) => CHANNEL_STEPS.reduce((k, s, i) => (t >= s.from ? i : k), 0)
