/**
 * The knots, bends and hitches of afloat item 23 (and the rolling hitch), with the one-line use the exam asks for,
 * the fuller uses from the Section VII Part D deck (slides 5–6, paraphrased) and plain-language tying steps that
 * go with the drawings in src/visuals/knotShapes.ts (#237). Steps are written fresh, not copied from any site.
 */

export interface Knot {
  id: 'figure-eight' | 'reef' | 'sheet-bend' | 'bowline' | 'clove' | 'rt2hh' | 'cleat' | 'rolling'
  name: string
  /** the one-line exam answer (standard item 33) */
  use: string
  /** every use worth knowing, the deck's included */
  uses: string[]
  /** one sentence per drawn step; absent for a knot with no drawing */
  steps?: string[]
}

export const KNOTS: Knot[] = [
  {
    id: 'figure-eight',
    name: 'Figure eight',
    use: 'A stopper knot in the end of a line, so it can’t pull out through a block or fairlead.',
    uses: ['A stopper knot in the end of a sheet or halyard, so it can’t run out through a block, a fairlead or a rope clutch.'],
    steps: [
      'Lead the end round in a loop and back across the front of the standing part.',
      'Take the end round behind the standing part.',
      'Bring the end down through the loop from the front.',
      'Pull the end and the standing part to tighten it: it looks like an 8.',
    ],
  },
  {
    id: 'reef',
    name: 'Reef knot',
    use: 'Joining two ends of the same line, or two lines of the same size, as when tying in a reef.',
    uses: ['Joining the ends of two lines of the same size.', 'Sail ties holding a lowered mainsail to the boom.', 'Tying the reef points, or the clew cringle of a reefed sail, down to the boom.'],
    steps: [
      'Lay the left end over the right end.',
      'Tuck it under and up: a half knot.',
      'Now lay the end in your right hand over the one in your left.',
      'Tuck it under and up through the middle: right over left.',
      'Pull both ends to set it. Each end lies beside its own standing part; if they don’t, it’s a granny.',
    ],
  },
  {
    id: 'sheet-bend',
    name: 'Double sheet bend',
    use: 'Joining two lines of different diameters. The extra turn makes it more secure than a single sheet bend.',
    uses: ['Joining two lines of unequal diameter.', 'Extending a line that is too short.'],
    steps: [
      'Make a bight in the end of the thicker line.',
      'Pass the end of the thin line up through the bight from underneath.',
      'Take it round behind both parts of the bight.',
      'Take it round behind the bight a second time, beside the first turn.',
      'Tuck the end under its own part, so it’s trapped against the bight, and pull tight.',
    ],
  },
  {
    id: 'bowline',
    name: 'Bowline',
    use: 'A temporary loop in the end of a line that won’t slip yet is easy to untie, even after a load.',
    uses: ['A loop in the end of a line that won’t slip or jam, yet unties easily after a load.', 'Tying the jib sheets to the clew of the sail.'],
    steps: [
      'Make a small loop in the standing part, with the part towards the end lying on top, and leave a big loop below.',
      'Bring the end up through the small loop from underneath.',
      'Take it round behind the standing part.',
      'Bring it back down through the small loop, beside itself. Hold the end and the side of the big loop, and pull the standing part to set it.',
    ],
  },
  {
    id: 'clove',
    name: 'Clove hitch',
    use: 'Tying a line to a spar or post, or holding the tiller centred when docked or anchored.',
    uses: ['Tying the tiller off in the centre of the cockpit.', 'A quick hitch to a post, spar or rail.'],
    steps: [
      'Pass the end round the post.',
      'Bring it across the front, over the standing part.',
      'Take it round the post again.',
      'Tuck the end under the diagonal, so both ends come out from under it, and pull tight.',
    ],
  },
  {
    id: 'rt2hh',
    name: 'Round turn and two half hitches',
    use: 'Tying a dock line to a ring or rail, or hanging fenders from a lifeline.',
    uses: ['Tying a line to a spar or rail.', 'Hanging fenders from the toe rail or the lifelines.', 'Tying a dock line to a ring or rail.'],
    steps: [
      'Take the end round the post.',
      'And round again: that’s the round turn, which takes the load.',
      'Take the end over and round the standing part, and tuck it under itself: the first half hitch.',
      'Make a second half hitch the same way, beside the first, and snug both up to the post.',
    ],
  },
  {
    id: 'cleat',
    name: 'Belay to a cleat',
    use: 'Making a line fast on a cleat: a full turn round the base, figure eights over the horns, then a locking hitch.',
    uses: ['Making a dock line, halyard or sheet fast on a cleat, ready to ease or release under load.'],
    steps: [
      'Lead the line to the far horn and take a full turn round the base, under both horns.',
      'Cross over the top and round under the other horn: a figure eight.',
      'Cross back over the top.',
      'Finish with a locking hitch: twist a loop so the tail lies under the last turn, beside it.',
    ],
  },
  {
    id: 'rolling',
    name: 'Rolling hitch',
    use: 'A friction hitch for attaching a line to a pole or another line under load, such as taking the strain off a jammed sheet.',
    uses: ['Taking the strain off a jammed sheet or an override on a winch.', 'Tying a line to a pole or another line when the pull is along it.'],
  },
]

export const knot = (id: Knot['id']) => KNOTS.find(k => k.id === id)!

/** Accepted spellings for typing each knot's name. */
export const KNOT_NAMES: Record<Knot['id'], string[]> = {
  'figure-eight': ['figure eight', 'figure 8', 'figure eight knot', 'figure 8 knot', 'figure of eight', 'figure of eight knot', 'figure-of-eight'],
  reef: ['reef knot', 'reef', 'square knot'],
  'sheet-bend': ['double sheet bend', 'sheet bend', 'double sheetbend', 'sheetbend'],
  bowline: ['bowline', 'bowline knot'],
  clove: ['clove hitch', 'clove'],
  rt2hh: ['round turn and two half hitches', 'round turn and 2 half hitches', 'round turn & two half hitches', 'round turn & 2 half hitches', 'round turn two half hitches', 'round turn with two half hitches', 'round turn and two half-hitches'],
  cleat: ['belay to a cleat', 'cleat hitch', 'belay', 'belaying', 'cleating', 'belay a line to a cleat', 'cleat'],
  rolling: ['rolling hitch'],
}
