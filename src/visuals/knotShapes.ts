import type { Pt, Shape, Strand } from './knotRope'

/**
 * The drawings for each knot (#237): a loose shape that the working end grows along, step by step, and a tight
 * (dressed) shape for the last step. z at a point: +1 this part is on top where it crosses, −1 underneath (or
 * behind the post, spar or cleat horn), 0 elsewhere. Every crossing must have a clear over and under: the tests
 * check it.
 */

export type KnotId = 'figure-eight' | 'reef' | 'sheet-bend' | 'bowline' | 'clove' | 'rt2hh' | 'cleat'

export interface KnotFrame {
  shape: 'loose' | 'tight'
  /** how far along each strand to draw, by point index; omitted = all */
  cuts?: number[]
}

export interface KnotDrawing {
  shapes: { loose: Shape; tight: Shape }
  steps: KnotFrame[]
}

const one = (pts: Pt[], workAt: number, w = 9): Strand => ({ pts, w, tones: [{ at: 0, tone: 'standing' }, { at: workAt, tone: 'working' }], open: 'start' })

/** Pull the inner points towards a centre, keeping the two ends where they are. */
const tighten = (pts: Pt[], cx: number, cy: number, k: number, keep = 1): Pt[] => pts.map((p, i) => (i < keep || i >= pts.length - keep ? p : [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k, p[2]]))

/* ---------- figure eight ---------- */
const F8: Pt[] = [
  [-10, 140, 0],
  [60, 140, 1],
  [112, 140, -1],
  [170, 138, 0],
  [188, 126, 1],
  [196, 96, 0],
  [178, 70, 0],
  [148, 68, 0],
  [127, 86, -1],
  [114, 108, 0],
  [111, 140, 1],
  [104, 168, 0],
  [80, 184, 0],
  [58, 168, 0],
  [60, 140, -1],
  [66, 108, 0],
  [92, 88, 0],
  [127, 86, 1],
  [160, 104, 0],
  [188, 126, -1],
  [212, 150, 0],
  [236, 176, 0],
]
const F8_TIGHT: Pt[] = [[-10, 134, 0], ...tighten(F8, 140, 125, 0.72, 0).slice(1, -1), [250, 186, 0]]

/* ---------- reef knot: two ends of a sail tie, left over right and under, then right over left and under ---------- */
const REEF_L: Pt[] = [
  [-10, 196, 0],
  [80, 188, 0],
  [130, 166, 0],
  [160, 150, 1],
  [180, 137, 0],
  [160, 124, -1],
  [140, 110, 0],
  [160, 96, -1],
  [180, 83, 0],
  [160, 70, 1],
  [140, 58, 0],
  [116, 62, 0],
  [102, 86, 0],
  [98, 114, 0],
]
const REEF_R: Pt[] = REEF_L.map(([x, y, z]) => [320 - x, y, -z])
const reefStrands = (l: Pt[], r: Pt[]): Strand[] => [
  { pts: l, w: 9, tones: [{ at: 0, tone: 'standing' }, { at: 3, tone: 'working' }], open: 'start' },
  { pts: r, w: 9, tones: [{ at: 0, tone: 'second' }], open: 'start' },
]

/* ---------- double sheet bend: the thin line goes up through the bight, round it twice, and tucks under itself ---------- */
const BIGHT: Pt[] = [
  [-10, 84, 0],
  [100, 84, 0],
  [190, 84, 0],
  [214, 92, 0],
  [222, 110, 1],
  [214, 128, 0],
  [190, 136, 0],
  [120, 136, 0],
  [84, 136, 0],
]
const THIN: Pt[] = [
  [330, 110, -1],
  [262, 110, -1],
  [222, 110, -1],
  [204, 108, -0.2],
  [186, 110, 1],
  [164, 122, 1],
  [140, 136, 1],
  [128, 150, 0.5],
  [118, 156, 0],
  [110, 148, -0.5],
  [114, 136, -1],
  [114, 110, -0.6],
  [116, 84, -1],
  [122, 70, 0],
  [138, 66, 0.4],
  [150, 84, 1],
  [151, 108, 0.6],
  [151, 130, 0.3],
  [153, 136, 0.5],
  [148, 160, 0.5],
  [124, 172, 0],
  [100, 160, -0.5],
  [100, 136, -1],
  [100, 110, -0.6],
  [102, 84, -1],
  [110, 58, 0],
  [140, 54, 0.4],
  [164, 84, 1],
  [166, 106, 0.6],
  [168, 123, 0.3],
  [170, 136, 0.5],
  [176, 158, 0.4],
]
const sheetStrands = (b: Pt[], a: Pt[]): Strand[] => [
  { pts: b, w: 13, tones: [{ at: 0, tone: 'second' }], open: 'start' },
  { pts: a, w: 7, tones: [{ at: 0, tone: 'standing' }, { at: 4, tone: 'working' }], open: 'start' },
]

/* ---------- bowline: the same structure as a sheet bend, the bight being the end's collar round the standing part ---------- */
const BOWLINE: Pt[] = (
  [
    [330, 110, 0],
    [262, 110, 0],
    [222, 110, -1],
    [204, 108, -0.2],
    [186, 110, 1],
    [164, 122, 1],
    [140, 136, 1],
    [128, 150, 0.5],
    [118, 156, 0],
    [110, 148, -0.5],
    [114, 136, -1],
    [114, 110, -0.6],
    [116, 84, -1],
    [122, 70, 0],
    [138, 66, 0.4],
    [150, 84, 1],
    [151, 108, 0.6],
    [151, 130, 0.3],
    [153, 136, 0.5],
    [152, 162, 0],
    [130, 196, 0],
    [70, 202, 0],
    [30, 162, 0],
    [34, 110, 0],
    [60, 86, 0],
    [100, 84, 0],
    [150, 84, 0],
    [190, 84, 0],
    [214, 92, 0],
    [222, 110, 1],
    [214, 128, 0],
    [190, 136, 0],
    [120, 136, 0],
    [84, 136, 0],
  ] as Pt[]
).map(([x, y, z]) => [x, y, -z]) // seen from the other side: the end goes up through the loop and round behind the standing part

/* ---------- clove hitch on a post: two turns, the diagonal riding over both ends ---------- */
const CLOVE: Pt[] = [
  [-10, 112, 0.5],
  [100, 112, 0.5],
  [161, 112, 0.3],
  [186, 107, 0],
  [160, 100, -1],
  [134, 94, 0],
  [146, 88, 0.6],
  [162, 112, 1],
  [169, 121, 1],
  [186, 134, 0],
  [160, 142, -1],
  [134, 132, 0],
  [148, 126, 0.4],
  [169, 121, 0.2],
  [196, 117, 0.5],
  [250, 116, 0.5],
  [292, 118, 0.5],
]

/* ---------- round turn and two half hitches on a post ---------- */
const RT2HH: Pt[] = [
  [-10, 90, 0],
  [100, 90, 0],
  [170, 90, 0],
  [181, 92, 0],
  [200, 96, -1],
  [221, 100, 0],
  [200, 106, 0.6],
  [179, 110, 0],
  [200, 114, -1],
  [221, 118, 0],
  [200, 124, 0.6],
  [179, 128, 0.3],
  [166, 132, 0],
  [154, 118, 0.6],
  [150, 90, 1],
  [148, 68, 0],
  [137, 60, 0],
  [126, 68, 0],
  [127, 90, -1],
  [129, 110, 0],
  [140, 116, 0],
  [151, 104, 0.3],
  [157, 90, 0.5],
  [162, 72, 0],
  [150, 50, 0],
  [120, 46, 0],
  [108, 64, 0],
  [107, 90, -1],
  [105, 112, 0],
  [93, 118, 0],
  [87, 106, 1],
  [86, 90, 1],
  [84, 68, 0],
  [73, 60, 0],
  [63, 68, 0],
  [64, 90, -1],
  [66, 110, 0],
  [77, 116, 0],
  [88, 102, 0.3],
  [93, 90, 0.5],
  [98, 76, 0],
]

/* ---------- belay to a cleat, seen from above ---------- */
const CLEAT: Pt[] = [
  [-10, 205, 0],
  [60, 170, 0],
  [130, 141, 0],
  [204, 136, 0],
  [226, 122, 0],
  [224, 110, -1],
  [216, 90, 0],
  [170, 87, 0],
  [124, 90, 0],
  [116, 110, -1],
  [124, 128, 0],
  [170, 110, 1],
  [212, 92, 0.5],
  [224, 110, -0.2],
  [212, 128, 0.5],
  [170, 110, 1.5],
  [128, 92, 0.6],
  [108, 98, 0.8],
  [106, 116, 0.8],
  [126, 112, 0.3],
  [146, 100, 0.2],
  [182, 107, 0.2],
  [198, 101, 0.2],
]

export const KNOT_DRAWINGS: Record<KnotId, KnotDrawing> = {
  'figure-eight': {
    shapes: { loose: { strands: [one(F8, 3)] }, tight: { strands: [one(F8_TIGHT, 3)] } },
    steps: [{ shape: 'loose', cuts: [11] }, { shape: 'loose', cuts: [16] }, { shape: 'loose' }, { shape: 'tight' }],
  },
  reef: {
    shapes: {
      loose: { strands: reefStrands(REEF_L, REEF_R) },
      tight: { strands: reefStrands(tighten(REEF_L, 120, 112, 0.7), tighten(REEF_R, 200, 112, 0.7)) },
    },
    steps: [
      { shape: 'loose', cuts: [4, 4] },
      { shape: 'loose', cuts: [6, 6] },
      { shape: 'loose', cuts: [8, 8] },
      { shape: 'loose' },
      { shape: 'tight' },
    ],
  },
  'sheet-bend': {
    shapes: {
      loose: { strands: sheetStrands(BIGHT, THIN) },
      tight: { strands: sheetStrands(BIGHT, THIN) },
    },
    steps: [{ shape: 'loose', cuts: [8, 1] }, { shape: 'loose', cuts: [8, 5] }, { shape: 'loose', cuts: [8, 16] }, { shape: 'loose', cuts: [8, 28] }, { shape: 'loose' }],
  },
  bowline: {
    shapes: { loose: { strands: [one(BOWLINE, 19)] }, tight: { strands: [one(BOWLINE, 19)] } },
    steps: [{ shape: 'loose', cuts: [24] }, { shape: 'loose', cuts: [27] }, { shape: 'loose', cuts: [30] }, { shape: 'loose' }],
  },
  clove: {
    shapes: { loose: { strands: [one(CLOVE, 3)], prop: { kind: 'post', x: 160, w: 40, top: 40 }, zoom: { k: 1.5, cx: 160, cy: 115 } }, tight: { strands: [one(CLOVE, 3)], prop: { kind: 'post', x: 160, w: 40, top: 40 }, zoom: { k: 1.5, cx: 160, cy: 115 } } },
    steps: [{ shape: 'loose', cuts: [6] }, { shape: 'loose', cuts: [9] }, { shape: 'loose', cuts: [12] }, { shape: 'loose' }],
  },
  rt2hh: {
    shapes: { loose: { strands: [one(RT2HH, 3)], prop: { kind: 'post', x: 200, w: 36, top: 30 }, zoom: { k: 1.25, cx: 150, cy: 100 } }, tight: { strands: [one(RT2HH, 3)], prop: { kind: 'post', x: 200, w: 36, top: 30 }, zoom: { k: 1.25, cx: 150, cy: 100 } } },
    steps: [{ shape: 'loose', cuts: [7] }, { shape: 'loose', cuts: [12] }, { shape: 'loose', cuts: [23] }, { shape: 'loose' }],
  },
  cleat: {
    shapes: { loose: { strands: [one(CLEAT, 3)], prop: { kind: 'cleat', cx: 170, cy: 110 }, zoom: { k: 1.45, cx: 172, cy: 125 } }, tight: { strands: [one(CLEAT, 3)], prop: { kind: 'cleat', cx: 170, cy: 110 }, zoom: { k: 1.45, cx: 172, cy: 125 } } },
    steps: [{ shape: 'loose', cuts: [10] }, { shape: 'loose', cuts: [14] }, { shape: 'loose', cuts: [16] }, { shape: 'loose' }],
  },
}
