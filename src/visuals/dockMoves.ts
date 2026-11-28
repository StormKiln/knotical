import { DOCK_LINES, FENDERS, type DockMove } from './DockLines'

/**
 * What the lines of a boat lying alongside a dock are for, as a pure model for the "cast off a line" demo.
 * A movement is free when no line that stops it is still on; fenders do a different job (they cushion the hull),
 * so a fender taken in means the hull meets the dock there.
 */

const ALL_LINES = DOCK_LINES.filter(l => l.layout === 'alongside')

/** The lines (ids) that stop a movement. */
export const stoppedBy = (move: DockMove): string[] => ALL_LINES.filter(l => l.stops?.includes(move)).map(l => l.id)

/**
 * The movements a gust or current can now cause, given the lines still on.
 * Both breast lines gone: the whole boat swings off. One gone: that end swings out. Aft-leading spring gone: the
 * boat surges forward. Forward-leading spring gone: it drifts back.
 */
export function freedMoves(present: ReadonlySet<string>): DockMove[] {
  const bow = present.has('breastbow')
  const stern = present.has('breaststern')
  const out: DockMove[] = []
  if (!bow && !stern) out.push('away')
  else if (!bow) out.push('bowout')
  else if (!stern) out.push('sternout')
  if (!present.has('aftspring')) out.push('forward')
  if (!present.has('forwardspring')) out.push('back')
  return out
}

/** Fenders no longer in place: the hull touches the dock there. */
export const scrapedAt = (present: ReadonlySet<string>): string[] => FENDERS.filter(f => !present.has(f.id)).map(f => f.id)

export const ALL_PARTS: string[] = [...ALL_LINES.map(l => l.id), ...FENDERS.map(f => f.id)]

export const MOVE_TEXT: Record<DockMove, string> = {
  away: 'With both breast lines gone, nothing holds the boat in, so the whole boat swings off the dock.',
  bowout: 'With the bow breast line gone, the bow swings out away from the dock.',
  sternout: 'With the stern breast line gone, the stern swings out away from the dock.',
  forward: 'With the aft-leading spring gone, nothing stops the boat surging forward along the dock.',
  back: 'With the forward-leading spring gone, nothing stops the boat drifting back along the dock.',
}

/** How the boat is drawn at full drift: a shift and a turn about a pivot, in the alongside picture's units. */
export const POSE: Record<DockMove, { dx: number; dy: number; rot: number; px: number; py: number }> = {
  away: { dx: 0, dy: 22, rot: 0, px: 0, py: 0 },
  bowout: { dx: 0, dy: 0, rot: -8, px: 344, py: 119 },
  sternout: { dx: 0, dy: 0, rot: 6, px: 40, py: 119 },
  forward: { dx: -14, dy: 0, rot: 0, px: 0, py: 0 },
  back: { dx: 14, dy: 0, rot: 0, px: 0, py: 0 },
}

/** The SVG transform for a boat `t` (0–1) of the way through a drift, plus a shove towards the dock for missing fenders. */
export function boatTransform(move: DockMove | null, t: number, towardDock = 0): string {
  const p = move ? POSE[move] : { dx: 0, dy: 0, rot: 0, px: 0, py: 0 }
  const dy = p.dy * t - towardDock
  return `translate(${(p.dx * t).toFixed(2)} ${dy.toFixed(2)}) rotate(${(p.rot * t).toFixed(2)} ${p.px} ${p.py})`
}
