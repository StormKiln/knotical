import { shuffle } from '../lib/random'

/**
 * Geometry for the numbered pins of a label-the-diagram question.
 *
 * A pin is a map-marker: its tip touches the part, its round head hangs above (or below) so the number never covers
 * what it points at. Sizes are in diagram units; the boat diagram is drawn about half size on a phone, so a
 * head of radius 22 is a 22 px disc there, large enough to read a two-digit number.
 */
export const PIN_R = 22
/** from the tip to the centre of the head */
export const PIN_LIFT = 34

export interface Pt {
  x: number
  y: number
}
export interface Bounds {
  x0: number
  y0: number
  x1: number
  y1: number
}
export type Dir = 1 | -1
export interface Placed extends Pt {
  dir: Dir
}

/** The boat diagram's viewBox (see BoatProfile). */
export const BOAT_BOUNDS: Bounds = { x0: 80, y0: 20, x1: 760, y1: 610 }

export const headOf = (p: Placed): Pt => ({ x: p.x, y: p.y + p.dir * PIN_LIFT })

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

/** Two pins clash when their heads touch, a head sits on the other's tip, or the tips almost coincide. */
export function clash(a: Placed, b: Placed): boolean {
  const ha = headOf(a)
  const hb = headOf(b)
  return dist(ha, hb) < 2 * PIN_R + 6 || dist(ha, b) < PIN_R + 8 || dist(hb, a) < PIN_R + 8 || dist(a, b) < 18
}

/** Does a pin at `p` hanging `dir` keep its whole head inside `bounds`? */
export function fits(p: Pt, dir: Dir, b: Bounds): boolean {
  const h = headOf({ ...p, dir })
  return h.x - PIN_R >= b.x0 + 2 && h.x + PIN_R <= b.x1 - 2 && h.y - PIN_R >= b.y0 + 2 && h.y + PIN_R <= b.y1 - 2
}

/**
 * Choose up to `n` of `candidates` whose pins don't overlap each other or leave the diagram, trying many random
 * orders and keeping the best. Returns fewer than `n` only if the diagram can't hold that many.
 */
export function choosePins<T extends Pt>(candidates: readonly T[], n: number, bounds: Bounds, attempts = 60): (T & Placed)[] {
  let best: (T & Placed)[] = []
  for (let a = 0; a < attempts && best.length < n; a++) {
    const out: (T & Placed)[] = []
    for (const c of shuffle(candidates)) {
      if (out.length === n) break
      const dirs: Dir[] = fits(c, -1, bounds) ? (fits(c, 1, bounds) ? [-1, 1] : [-1]) : fits(c, 1, bounds) ? [1] : []
      for (const dir of dirs) {
        const placed = { ...c, dir }
        if (out.every(o => !clash(o, placed))) {
          out.push(placed)
          break
        }
      }
    }
    if (out.length > best.length) best = out
  }
  return best
}

/** The directions diagram's viewBox (see LabelDiagram, diagram 'directions'). */
export const DIRECTIONS_BOUNDS: Bounds = { x0: -200, y0: -230, x1: 200, y1: 230 }
/** The deck plan's viewBox (see DeckPlan). */
export const DECK_BOUNDS: Bounds = { x0: 0, y0: 0, x1: 840, y1: 360 }
/** The bow-on rig view's viewBox (see RigFront). */
export const RIG_FRONT_BOUNDS: Bounds = { x0: 0, y0: 0, x1: 520, y1: 640 }

/** The four lights of a power-driven vessel for the label question: tips sit inside each arc, heads hang clear. viewBox -200 -200 400 400. */
export const LIGHT_LABEL_PINS: { id: 'port' | 'starboard' | 'stern' | 'masthead'; x: number; y: number; dir: 1 | -1 }[] = [
  { id: 'masthead', x: 0, y: -140, dir: -1 },
  { id: 'starboard', x: 66, y: -40, dir: -1 },
  { id: 'port', x: -66, y: -40, dir: -1 },
  { id: 'stern', x: 0, y: 72, dir: 1 },
]

export const LIGHTS_LABEL_BOUNDS: Bounds = { x0: -200, y0: -200, x1: 200, y1: 200 }

/** The label stage for the body: the body figure (viewBox 240 × 420) drawn centred in this box, under BODY_TOP of headroom. */
export const BODY_BOUNDS: Bounds = { x0: 0, y0: 0, x1: 480, y1: 480 }
export const BODY_TOP = 40

/** The cloud atlas sky (see CloudAtlas, viewBox 0 0 880 600). */
export const SKY_BOUNDS: Bounds = { x0: 0, y0: 0, x1: 880, y1: 600 }
