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
  [124, 42, 0],
]
/* the finished reef, flat: each rope's bight hooks the other's two parts, both of a rope's parts pass the same side of the
   other bight, and each tail lies beside its own standing part */
const REEF_TIGHT_L: Pt[] = [
  [-10, 140, 0],
  [50, 130, 0],
  [90, 120, 1],
  [160, 126, -1],
  [204, 134, 0],
  [228, 126, 0.5],
  [232, 120, 1],
  [238, 110, 0.5],
  [232, 100, 1],
  [214, 88, 0],
  [160, 94, -1],
  [90, 100, 1],
  [56, 92, 0],
  [30, 86, 0],
]
const REEF_TIGHT_R: Pt[] = [
  [330, 100, 0],
  [270, 100, 0],
  [232, 100, -1],
  [204, 100, 0],
  [160, 94, 1],
  [124, 86, 0],
  [100, 88, -0.5],
  [90, 100, -1],
  [86, 110, -0.5],
  [90, 120, -1],
  [100, 132, -0.5],
  [124, 136, 0],
  [160, 126, 1],
  [204, 120, 0],
  [232, 120, -1],
  [264, 120, 0],
  [292, 124, 0],
]
/** The flat reef is drawn compact; open it up vertically so every crossing shows. */
const stretch = (pts: Pt[]): Pt[] => pts.map(([x, y, z]) => [x, 112 + (y - 110) * 2.4, z])
const REEF_R: Pt[] = REEF_L.map(([x, y, z]) => [320 - x, y, -z])
const reefStrands = (l: Pt[], r: Pt[]): Strand[] => [
  { pts: l, w: 9, tones: [{ at: 0, tone: 'standing' }, { at: 3, tone: 'working' }], open: 'start' },
  { pts: r, w: 9, tones: [{ at: 0, tone: 'second' }], open: 'start' },
]

/* ---------- double sheet bend: the thin line goes up through the bight, round it twice, and tucks under itself ---------- */
const BIGHT: Pt[] = [
  [-10, 60, 0],
  [150, 60, 0],
  [236, 60, 0],
  [262, 72, 0],
  [272, 110, 1],
  [262, 148, 0],
  [236, 160, 0],
  [150, 160, 0],
  [110, 160, 0],
]
const THIN: Pt[] = [
  [340, 110, 0],
  [300, 110, 0],
  [272, 110, -1],
  [256, 104, -0.3],
  [244, 102, 0.6],
  [222, 130, 1],
  [200, 160, 1],
  [192, 182, 0.5],
  [176, 186, 0],
  [166, 174, -0.5],
  [166, 160, -1],
  [166, 110, -0.6],
  [166, 60, -1],
  [170, 42, 0],
  [186, 36, 0.4],
  [198, 60, 1],
  [206, 100, 0.6],
  [214, 133, 0.3],
  [218, 160, 0.5],
  [214, 192, 0.3],
  [180, 202, 0],
  [150, 192, -0.5],
  [146, 160, -1],
  [146, 110, -0.6],
  [146, 60, -1],
  [154, 28, 0],
  [200, 20, 0.3],
  [222, 36, 0.6],
  [224, 60, 1],
  [229, 100, 0.6],
  [233, 118, 0.3],
  [238, 160, 0.5],
  [244, 184, 0.4],
]
const sheetStrands = (b: Pt[], a: Pt[]): Strand[] => [
  { pts: b, w: 13, tones: [{ at: 0, tone: 'second' }], open: 'start' },
  { pts: a, w: 7, tones: [{ at: 0, tone: 'standing' }, { at: 4, tone: 'working' }], open: 'start' },
]

/* ---------- bowline: the same structure as a sheet bend, the bight being the end's collar round the standing part ---------- */
const BOWLINE: Pt[] = (
  [
    [340, 110, 0],
    [300, 110, 0],
    [272, 110, -1],
    [256, 104, -0.3],
    [244, 102, 0.6],
    [222, 130, 1],
    [200, 160, 1],
    [192, 182, 0.5],
    [176, 186, 0],
    [166, 174, -0.5],
    [166, 160, -1],
    [166, 110, -0.6],
    [166, 60, -1],
    [170, 42, 0],
    [186, 36, 0.4],
    [198, 60, 1],
    [206, 100, 0.6],
    [214, 133, 0.3],
    [218, 160, 0.5],
    [218, 190, 0],
    [180, 208, 0],
    [100, 208, 0],
    [40, 178, 0],
    [28, 112, 0],
    [50, 68, 0],
    [100, 60, 0],
    [166, 60, 0],
    [198, 60, 0],
    [236, 60, 0],
    [262, 72, 0],
    [272, 110, 1],
    [262, 148, 0],
    [236, 160, 0],
    [200, 160, 0],
    [160, 160, 0],
    [120, 160, 0],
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
  [120, 90, 0],
  [200, 90, 0],
  [211, 92, 0],
  [230, 96, -1],
  [251, 100, 0],
  [230, 106, 0.6],
  [209, 110, 0],
  [230, 114, -1],
  [251, 118, 0],
  [230, 124, 0.6],
  [209, 128, 0.3],
  [198, 128, 0],
  [192, 110, 0.6],
  [190, 90, 1],
  [188, 80, 0],
  [182, 76, 0],
  [176, 80, 0],
  [176, 90, -1],
  [177, 100, 0],
  [185, 104, 0],
  [192, 98, 0.2],
  [202, 90, 0.6],
  [206, 78, 0],
  [198, 64, 0],
  [176, 62, 0],
  [164, 70, 0],
  [162, 90, -1],
  [161, 104, 0],
  [150, 108, 0],
  [142, 102, 0.6],
  [140, 90, 1],
  [138, 80, 0],
  [132, 76, 0],
  [126, 80, 0],
  [126, 90, -1],
  [127, 100, 0],
  [135, 104, 0],
  [142, 98, 0.2],
  [150, 90, 0.6],
  [154, 78, 0],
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
  [102, 90, 0.8],
  [94, 108, 0.8],
  [108, 124, 0.6],
  [132, 112, 0.3],
  [150, 98, 0.1],
  [172, 102, 0.1],
  [194, 104, 0.2],
  [212, 100, 0.3],
]

export const KNOT_DRAWINGS: Record<KnotId, KnotDrawing> = {
  'figure-eight': {
    shapes: { loose: { strands: [one(F8, 3)] }, tight: { strands: [one(F8_TIGHT, 3)] } },
    steps: [{ shape: 'loose', cuts: [11] }, { shape: 'loose', cuts: [16] }, { shape: 'loose' }, { shape: 'tight' }],
  },
  reef: {
    shapes: {
      loose: { strands: reefStrands(REEF_L, REEF_R) },
      tight: { strands: reefStrands(stretch(REEF_TIGHT_L), stretch(REEF_TIGHT_R)) },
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
    steps: [{ shape: 'loose', cuts: [8, 1] }, { shape: 'loose', cuts: [8, 4] }, { shape: 'loose', cuts: [8, 15] }, { shape: 'loose', cuts: [8, 28] }, { shape: 'loose' }],
  },
  bowline: {
    shapes: { loose: { strands: [one(BOWLINE, 19)] }, tight: { strands: [one(BOWLINE, 19)] } },
    steps: [{ shape: 'loose', cuts: [25] }, { shape: 'loose', cuts: [28] }, { shape: 'loose', cuts: [31] }, { shape: 'loose' }],
  },
  clove: {
    shapes: { loose: { strands: [one(CLOVE, 3)], prop: { kind: 'post', x: 160, w: 40, top: 40 }, zoom: { k: 1.5, cx: 160, cy: 115 } }, tight: { strands: [one(CLOVE, 3)], prop: { kind: 'post', x: 160, w: 40, top: 40 }, zoom: { k: 1.5, cx: 160, cy: 115 } } },
    steps: [{ shape: 'loose', cuts: [6] }, { shape: 'loose', cuts: [9] }, { shape: 'loose', cuts: [12] }, { shape: 'loose' }],
  },
  rt2hh: {
    shapes: { loose: { strands: [one(RT2HH, 4, 7)], prop: { kind: 'post', x: 230, w: 36, top: 30 }, zoom: { k: 1.6, cx: 182, cy: 100 } }, tight: { strands: [one(RT2HH, 4, 7)], prop: { kind: 'post', x: 230, w: 36, top: 30 }, zoom: { k: 1.6, cx: 182, cy: 100 } } },
    steps: [{ shape: 'loose', cuts: [7] }, { shape: 'loose', cuts: [12] }, { shape: 'loose', cuts: [23] }, { shape: 'loose' }],
  },
  cleat: {
    shapes: { loose: { strands: [one(CLEAT, 3)], prop: { kind: 'cleat', cx: 170, cy: 110 }, zoom: { k: 1.45, cx: 172, cy: 125 } }, tight: { strands: [one(CLEAT, 3)], prop: { kind: 'cleat', cx: 170, cy: 110 }, zoom: { k: 1.45, cx: 172, cy: 125 } } },
    steps: [{ shape: 'loose', cuts: [10] }, { shape: 'loose', cuts: [14] }, { shape: 'loose', cuts: [16] }, { shape: 'loose' }],
  },
}
