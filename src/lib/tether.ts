/**
 * Tether-point picker geometry and verdicts (#419), for the “Harnesses, pulpits and lifelines” lesson.
 * A plan view of a deck (bow to the right, y grows towards starboard). Lengths are drawing units, not metres:
 * the lesson gives no tether length, only “short” versus “long enough to go over the side”.
 */

export interface Pt {
  x: number
  y: number
}

export type AnchorId = 'windward-jackline' | 'leeward-jackline' | 'strong-point' | 'lifeline' | 'pulpit'
export type TetherId = 'short' | 'long'
export type WindSide = 'port' | 'starboard'

/** The deck edge, a convex outline, stern at the left and bow tip at the right. */
export const DECK: Pt[] = [
  { x: 30, y: 62 },
  { x: 110, y: 42 },
  { x: 220, y: 38 },
  { x: 300, y: 55 },
  { x: 380, y: 100 },
  { x: 300, y: 145 },
  { x: 220, y: 162 },
  { x: 110, y: 158 },
  { x: 30, y: 138 },
]

export const CENTRE_Y = 100
const JACK_X0 = 110
const JACK_X1 = 250
const JACK_OFFSET = 34

/** The port jackline is on the low-y side (bow right, so port is the top of the drawing). */
export const JACKLINES: Record<WindSide, [Pt, Pt]> = {
  port: [
    { x: JACK_X0, y: CENTRE_Y - JACK_OFFSET },
    { x: JACK_X1, y: CENTRE_Y - JACK_OFFSET },
  ],
  starboard: [
    { x: JACK_X0, y: CENTRE_Y + JACK_OFFSET },
    { x: JACK_X1, y: CENTRE_Y + JACK_OFFSET },
  ],
}
export const STRONG_POINT: Pt = { x: 190, y: CENTRE_Y }
export const PULPIT: Pt = { x: 368, y: CENTRE_Y }

/** Short stays inside the deck from any jackline; long reaches the water from anywhere on the deck. */
export const TETHER_LENGTH: Record<TetherId, number> = { short: 18, long: 70 }

export const ANCHORS: { id: AnchorId; label: string }[] = [
  { id: 'windward-jackline', label: 'Windward jackline' },
  { id: 'leeward-jackline', label: 'Leeward jackline' },
  { id: 'strong-point', label: 'Strong point' },
  { id: 'lifeline', label: 'Lifeline' },
  { id: 'pulpit', label: 'Pulpit' },
]

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

export function closestOnSegment(p: Pt, a: Pt, b: Pt): Pt {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  if (len2 === 0) return { ...a }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2))
  return { x: a.x + t * dx, y: a.y + t * dy }
}

/** The nearest point on the deck edge, and its distance. */
export function nearestEdge(p: Pt): { point: Pt; d: number } {
  let best = { point: DECK[0], d: Infinity }
  for (let i = 0; i < DECK.length; i++) {
    const c = closestOnSegment(p, DECK[i], DECK[(i + 1) % DECK.length])
    const d = dist(p, c)
    if (d < best.d) best = { point: c, d }
  }
  return best
}

/** Inside the convex deck outline. */
export function onDeck(p: Pt): boolean {
  let sign = 0
  for (let i = 0; i < DECK.length; i++) {
    const a = DECK[i]
    const b = DECK[(i + 1) % DECK.length]
    const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
    if (cross === 0) continue
    const s = cross > 0 ? 1 : -1
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return true
}

export interface Setup {
  anchor: AnchorId
  tether: TetherId
  wind: WindSide
}

/** The side the wind is on is the windward side, so the windward jackline is the one on that side. */
export function jacklineFor(anchor: AnchorId, wind: WindSide): [Pt, Pt] | null {
  if (anchor === 'windward-jackline') return JACKLINES[wind]
  if (anchor === 'leeward-jackline') return JACKLINES[wind === 'port' ? 'starboard' : 'port']
  return null
}

/** Where the clip is while the wearer stands at `wearer`: a jackline and a lifeline let it slide along. */
export function clipPoint(s: Setup, wearer: Pt): Pt {
  const jack = jacklineFor(s.anchor, s.wind)
  if (jack) return closestOnSegment(wearer, jack[0], jack[1])
  if (s.anchor === 'strong-point') return STRONG_POINT
  if (s.anchor === 'pulpit') return PULPIT
  return nearestEdge(wearer).point
}

/** Whether the tether lets the wearer stand there at all (it goes taut at its length). */
export function canStand(s: Setup, p: Pt): boolean {
  return onDeck(p) && dist(p, clipPoint(s, p)) <= TETHER_LENGTH[s.tether] + 1e-9
}

export const DEFAULT_WEARER: Pt = { x: 170, y: CENTRE_Y - JACK_OFFSET + 4 }

/** The wearer's nearest allowed spot if the setup changes under them (the tether has gone taut or they are off the deck). */
export function settle(s: Setup, p: Pt): Pt {
  if (canStand(s, p)) return p
  // walk back towards where the clip is until the tether allows it
  for (let k = 1; k <= 20; k++) {
    const c = clipPoint(s, p)
    const q = { x: p.x + ((c.x - p.x) * k) / 20, y: p.y + ((c.y - p.y) * k) / 20 }
    if (canStand(s, q)) return q
  }
  return clipPoint(s, p)
}

export type Status = 'good' | 'warn' | 'bad'

export interface Verdict {
  status: Status
  headline: string
  notes: string[]
  clip: Pt
  reach: number
  /** distance from the clip to the deck edge */
  toEdge: number
  /** the tether is long enough to let the wearer go over the side */
  overboard: boolean
  anchorOk: boolean
}

/** The lesson's advice, applied: strong point or jackline, windward side preferred, short tether. */
export function judge(s: Setup, wearer: Pt): Verdict {
  const clip = clipPoint(s, wearer)
  const reach = TETHER_LENGTH[s.tether]
  const toEdge = nearestEdge(clip).d
  const overboard = reach > toEdge
  const anchorOk = s.anchor !== 'lifeline' && s.anchor !== 'pulpit'
  const notes: string[] = []
  if (!anchorOk) {
    notes.push('Pulpits and lifelines are a fence and a handhold. They aren’t built for the load, so they aren’t strong enough to be a harness anchor.')
    notes.push('Clip to a strong point or a jackline instead.')
  }
  if (overboard && anchorOk) {
    notes.push('This tether is long enough to let you go over the side and be dragged alongside the hull, which can be worse than being free. Keep it short.')
  } else if (anchorOk) {
    notes.push('The tether is too short to take you over the side: the reach stays on deck.')
  }
  if (s.anchor === 'leeward-jackline') notes.push('Prefer the windward side.')
  if (s.anchor === 'windward-jackline') notes.push('Windward side: the side the lesson prefers.')
  let status: Status = 'good'
  let headline = 'Keeps you aboard'
  if (!anchorOk) {
    status = 'bad'
    headline = 'Wrong anchor: not a harness point'
  } else if (overboard) {
    status = 'bad'
    headline = 'Too long: you could go over the side'
  } else if (s.anchor === 'leeward-jackline') {
    status = 'warn'
    headline = 'Keeps you aboard, but not the preferred side'
  }
  return { status, headline, notes, clip, reach, toEdge, overboard, anchorOk }
}

export type Dir = 'left' | 'right' | 'up' | 'down'
export const STEP = 8

/** One keyboard step along the deck; stays put if the next spot is off the deck or beyond the tether. */
export function step(s: Setup, p: Pt, dir: Dir): { to: Pt; blocked: 'deck' | 'tether' | null } {
  const q = {
    x: p.x + (dir === 'right' ? STEP : dir === 'left' ? -STEP : 0),
    y: p.y + (dir === 'down' ? STEP : dir === 'up' ? -STEP : 0),
  }
  if (!onDeck(q)) return { to: p, blocked: 'deck' }
  if (!canStand(s, q)) return { to: p, blocked: 'tether' }
  return { to: q, blocked: null }
}
