/**
 * The winch practice in the knots › lines lesson (Coiling and winches). Everything here comes from that lesson:
 * wrap clockwise, usually three or four turns, from the bottom up; keep tension on the tail to avoid an override
 * (a turn trapped under another); to clear one, take the load off with another line (a rolling hitch to a second
 * winch), then free the turns; fit the handle after the line is loaded and take it out when you are done.
 */

/** The drawing has room for this many turns; it is a limit of the picture, not a rule of seamanship. */
export const MAX_TURNS = 6

export type Note = 'start' | 'wrapped' | 'slack-wrap' | 'wrong-way' | 'full' | 'no-turns' | 'loaded' | 'override' | 'relieved' | 'freed' | 'handle-on' | 'handle-off'

export interface WinchState {
  /** One entry per turn, bottom first; true means the turn is trapped under another. */
  turns: boolean[]
  /** Whether the student is keeping tension on the tail while wrapping. */
  tension: boolean
  loaded: boolean
  /** The load has been taken off with a second line (rolling hitch to another winch). */
  relieved: boolean
  handle: boolean
  note: Note
}

export const initialWinch = (): WinchState => ({ turns: [], tension: true, loaded: false, relieved: false, handle: false, note: 'start' })

export const hasOverride = (s: WinchState) => s.turns.some(Boolean)

/** True once the line is under load, so more turns can't be added. */
const locked = (s: WinchState) => s.loaded || s.relieved

/** Put a turn on clockwise. With the tail slack the new turn rides over the one below and traps it: an override. */
export function wrapClockwise(s: WinchState): WinchState {
  if (locked(s)) return s
  if (s.turns.length >= MAX_TURNS) return { ...s, note: 'full' }
  const rides = !s.tension && s.turns.length > 0
  const turns = rides ? s.turns.map((t, i) => t || i === s.turns.length - 1) : s.turns
  return { ...s, turns: [...turns, false], note: rides ? 'slack-wrap' : 'wrapped' }
}

/** Wrapping the other way is refused: the lesson says wraps go on clockwise. */
export function wrapAnticlockwise(s: WinchState): WinchState {
  return locked(s) ? s : { ...s, note: 'wrong-way' }
}

export function setTension(s: WinchState, tension: boolean): WinchState {
  return locked(s) ? s : { ...s, tension }
}

/** Put the load on the line. */
export function loadLine(s: WinchState): WinchState {
  if (locked(s)) return s
  if (s.turns.length === 0) return { ...s, note: 'no-turns' }
  return { ...s, loaded: true, note: hasOverride(s) ? 'override' : 'loaded' }
}

/** Take the load off with another line: a rolling hitch to a second winch. Only meaningful for an override. */
export function takeLoadOff(s: WinchState): WinchState {
  if (!s.loaded || !hasOverride(s)) return s
  return { ...s, loaded: false, relieved: true, handle: false, note: 'relieved' }
}

/** With the load held by the second line, free the turns. Wraps come off, ready to start again. */
export function freeTurns(s: WinchState): WinchState {
  if (!s.relieved) return s
  return { ...initialWinch(), tension: s.tension, note: 'freed' }
}

/** The handle goes in after the line is loaded, and comes out when you are done. */
export function toggleHandle(s: WinchState): WinchState {
  if (s.handle) return { ...s, handle: false, note: 'handle-off' }
  if (!s.loaded || hasOverride(s)) return s
  return { ...s, handle: true, note: 'handle-on' }
}

export function reset(): WinchState {
  return initialWinch()
}

export const NOTES: Record<Note, string> = {
  start: 'Wrap clockwise, usually three or four turns, from the bottom up. Keep tension on the tail.',
  wrapped: 'Clockwise, from the bottom up, with tension on the tail: each turn lies beside the last.',
  'slack-wrap': 'The tail went slack, so this turn rode over the one below and trapped it. That is an override.',
  'wrong-way': 'Not that way: wraps go on clockwise, the way almost all winches turn.',
  full: 'The drawing has no room for more turns.',
  'no-turns': 'Wrap the line on first.',
  loaded: 'Loaded, with no override. Keep tension on the tail and your hands flat and clear of the drum.',
  override: 'Override: a turn is trapped under another. Take the load off with another line (a rolling hitch to a second winch), then free the turns.',
  relieved: 'The rolling hitch on a second winch is carrying the load. Now the turns can be freed.',
  freed: 'Turns free. Wrap clockwise again, from the bottom up, keeping tension on the tail.',
  'handle-on': 'The handle goes in after the line is loaded. Take it out when you are done so it can’t spin or fly off.',
  'handle-off': 'Handle out, so it can’t spin or fly off.',
}

/** Short status for the readout under the drawing. */
export function describeWinch(s: WinchState): string {
  const n = s.turns.length
  const turns = n === 0 ? 'No turns on the winch' : `${n} ${n === 1 ? 'turn' : 'turns'} on the winch`
  const bits = [turns]
  if (hasOverride(s)) bits.push('one trapped under another (an override)')
  if (s.relieved) bits.push('load held by a rolling hitch to a second winch')
  else if (s.loaded) bits.push('line loaded')
  if (s.handle) bits.push('handle in')
  return bits.join(', ')
}
