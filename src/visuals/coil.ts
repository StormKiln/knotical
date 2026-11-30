/**
 * The two coils and three ways to secure them from the knots › lines lesson (Coiling and winches).
 * The text lives in content/terms.ts (COIL_STYLES, COIL_SECURING); this file only holds the geometry for the drawing.
 * Loop counts and sizes are schematic: the lesson gives no number of loops.
 */

export type CoilStyle = 'perfect' | 'eight'
export type Securing = 'temporary' | 'sea-coil' | 'pull-through'

/** How many loops the drawing lays (schematic). */
export const LOOPS = 5

export const COIL_OPTIONS: { value: CoilStyle; label: string; term: string }[] = [
  { value: 'perfect', label: 'Perfect coil', term: 'Perfect coil' },
  { value: 'eight', label: 'Figure-eight coil', term: 'Figure-eight coil' },
]

export const SECURING_OPTIONS: { value: Securing; label: string; term: string }[] = [
  { value: 'temporary', label: 'Temporary', term: 'Temporary' },
  { value: 'sea-coil', label: 'Sea-coil', term: 'Sea-coil' },
  { value: 'pull-through', label: 'Pull-through', term: 'Pull-through' },
]

export interface Loop {
  /** SVG path of the loop. */
  d: string
  /** +1 and -1 are opposite senses of rotation; a perfect coil has the same sense on every loop. */
  sense: 1 | -1
}

const CX = 110
const CY = 100

/** Loop i (0-based) of a coil of the given style, in a 220 x 200 box. */
export function loop(style: CoilStyle, i: number): Loop {
  if (style === 'perfect') {
    // Same way round, each the same size, stacked with a small offset so every loop shows.
    const r = 62
    const dx = (i - (LOOPS - 1) / 2) * 7
    const dy = (i - (LOOPS - 1) / 2) * 5
    const x = CX + dx
    const y = CY + dy
    return { d: `M ${x - r} ${y} a ${r} ${r} 0 1 1 ${2 * r} 0 a ${r} ${r} 0 1 1 ${-2 * r} 0`, sense: 1 }
  }
  // Figure eight, drawn upright: each loop is one lobe, and every lobe starts and ends at the same crossing point in
  // the middle, so the line runs round one lobe one way, crosses, and runs round the other lobe the other way.
  const top = i % 2 === 0
  const k = Math.floor(i / 2)
  const reach = 76 - k * 12 // from the crossing to the end of the lobe
  const half = 46 - k * 8 // half the lobe's width
  const s = top ? -1 : 1
  const yo = CY + s * reach
  const c1 = CY + s * reach * 0.3
  const d = `M ${CX} ${CY} C ${CX - half} ${c1}, ${CX - half} ${yo}, ${CX} ${yo} C ${CX + half} ${yo}, ${CX + half} ${c1}, ${CX} ${CY}`
  // On screen the top lobe runs clockwise (up the left, over the top) and the bottom lobe anticlockwise.
  return { d, sense: top ? 1 : -1 }
}

export const coilLoops = (style: CoilStyle): Loop[] => Array.from({ length: LOOPS }, (_, i) => loop(style, i))

/** True when every loop turns the same way round (a perfect coil) rather than alternating. */
export const allSameSense = (loops: Loop[]) => loops.every(l => l.sense === loops[0].sense)

/** Words for the drawing, taken from the lesson. */
export function coilLabel(style: CoilStyle, laid: number): string {
  const what = style === 'perfect' ? 'Perfect coil: loops all laid the same way round, each the same size' : 'Figure-eight coil: loops laid in a figure eight, so twists don’t build up'
  return `${what}. ${laid} of ${LOOPS} loops laid in this drawing.`
}
