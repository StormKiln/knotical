import type { Question } from '../quiz/types'
import { mc } from '../quiz/helpers'
import { pick, sample } from '../lib/random'
import { describe, family, parseCharacter } from '../visuals/lightRhythm'

/**
 * "Watch the light" (#383): a lamp blinks the light character, with no period bar, and the student names it. Each wrong
 * option differs from the right one in exactly one property (class or group, colour or period), so the question is
 * about what they saw. Once answered, the Chart 1 period bar slides in under the lamp (LampWatch.tsx).
 * Very quick lights (UQ) are left out: nothing here flashes faster than 2 times a second (WCAG 2.3.1; see lampQuestions.test.ts).
 */

const PATTERNS = ['Fl', 'Fl(2)', 'Fl(3)', 'Fl(2+1)', 'LFl', 'Q', 'Q(3)', 'Q(9)', 'Q(6)+LFl', 'IQ', 'Oc', 'Oc(2)', 'Oc(2+3)', 'Iso'] as const
type Pattern = (typeof PATTERNS)[number]
/** the periods Chart 1 lights of each pattern commonly have; none for a pattern that is not given one */
export const LAMP_PERIODS: Record<Pattern, number[]> = {
  Fl: [4, 5, 6, 8, 10],
  'Fl(2)': [6, 8, 10],
  'Fl(3)': [10, 12, 15],
  'Fl(2+1)': [10, 12],
  LFl: [8, 10, 12],
  Q: [],
  'Q(3)': [10],
  'Q(9)': [15],
  'Q(6)+LFl': [15],
  IQ: [],
  Oc: [4, 5, 6, 8, 10],
  'Oc(2)': [8, 10, 12, 15],
  'Oc(2+3)': [15],
  Iso: [4, 6, 8, 10],
}
/** the cardinal characters: cardinal lights are always white (buoys.ts), so these are never drawn in another colour */
const WHITE_ONLY: Pattern[] = ['Q(3)', 'Q(9)', 'Q(6)+LFl']
const whiteOnly = (x: Pattern) => WHITE_ONLY.includes(x)

/** pairs too alike to tell apart by watching for a cycle or two */
const CLOSE: [Pattern, Pattern][] = [
  ['Fl(3)', 'Q(3)'],
  ['Fl(2)', 'Fl(2+1)'],
  ['Q(9)', 'Q(6)+LFl'],
]
const near = (a: Pattern, b: Pattern) => CLOSE.some(([x, y]) => (x === a && y === b) || (x === b && y === a))

type Colour = 'R' | 'G' | 'W'
/** Red and green are never each other's distractor: a student who can't tell them apart would be guessing. White is the odd one out. */
const otherColours = (c: Colour): Colour[] => (c === 'W' ? ['R', 'G'] : ['W'])

export const lampText = (pat: Pattern, col: Colour, p?: number) => `${pat} ${col}${p !== undefined ? ` ${p}s` : ''}`

export const LAMP_CHARACTERS: string[] = PATTERNS.flatMap(pat => (whiteOnly(pat) ? (['W'] as Colour[]) : (['R', 'G', 'W'] as Colour[])).flatMap(col => (LAMP_PERIODS[pat].length ? LAMP_PERIODS[pat].map(p => lampText(pat, col, p)) : [lampText(pat, col)])))

export const lampQ = (): Question => {
  const pat = pick([...PATTERNS])
  const col = whiteOnly(pat) ? 'W' : pick<Colour>(['R', 'G', 'W'])
  const periods = LAMP_PERIODS[pat]
  const p = periods.length ? pick(periods) : undefined
  const right = lampText(pat, col, p)
  // one property changed at a time: the colour, the period, or the class or group (a pattern that is also drawn with this period)
  const colours = (whiteOnly(pat) ? [] : otherColours(col)).map(c => lampText(pat, c, p))
  const periodsOther = periods.filter(x => x !== p).map(x => lampText(pat, col, x))
  const classes = PATTERNS.filter(x => x !== pat && !near(x, pat) && (col === 'W' || !whiteOnly(x)) && (p === undefined ? LAMP_PERIODS[x].length === 0 : LAMP_PERIODS[x].includes(p))).map(x => lampText(x, col, p))
  const wrong = [...sample(colours, 1), ...sample(periodsOther, 1), ...sample(classes, 3)].slice(0, 3)
  // short of options (a pattern with no period, or a period few patterns share): top up one property at a time
  const spare = sample([...colours, ...periodsOther].filter(x => !wrong.includes(x)), 3)
  wrong.push(...spare.slice(0, 3 - wrong.length))
  // a pattern with no period has too few single-property neighbours: borrow patterns that carry their usual period
  while (wrong.length < 3) {
    const x = pick(PATTERNS.filter(y => y !== pat && !near(y, pat) && (col === 'W' || !whiteOnly(y))))
    const t = lampText(x, col, LAMP_PERIODS[x][0])
    if (!wrong.includes(t)) wrong.push(t)
  }
  const ch = parseCharacter(right)
  const fam = family(ch)
  const why = fam === 'flashing' ? 'the light spells were shorter than the dark ones, which is the flashing family' : fam === 'occulting' ? 'the light spells were longer than the dark ones, which is occulting' : 'light and dark were equal, which is isophase'
  return {
    ...mc(
      'Watch the light. Which light is it? (Tap at the start of each cycle to time the period. With animation off, the period bar is shown instead.)',
      right,
      wrong,
      `${describe(ch)}. In one period ${why}. Chart No. 1 (section P, Lights) gives the class first, then any group, the colour and the period of one full cycle: ${right}.`,
      { type: 'lightchar', char: right, watch: true },
    ),
    key: 'light-lamp-watch',
  }
}
