import type { VisualSpec } from '../visuals/spec'

interface Base {
  prompt: string
  explain?: string
  visual?: VisualSpec
  /** id of the lesson (in the question's section) that teaches this; content authors may fill this in */
  lesson?: string
  /** the bank this question was drawn from; set by buildQuiz/buildExam, used to link back to the section */
  source?: Bank
  /**
   * Stable identity override for the review history (see itemId.ts). Set it on a generator whose prompt or
   * answer text varies between draws but which is conceptually one question.
   */
  key?: string
  /** set by `resolve` when this came from a generator (so numbers in its text are variables, not identity) */
  gen?: boolean
  /** the bank item this was resolved from; lets a retry re-roll a generator or reshuffle a fixed question */
  origin?: BankItem
}

export interface MCQ extends Base {
  kind: 'mcq'
  options: string[]
  answer: number
  /** leave the options as authored: not shuffled, and not sorted even if they are numbers */
  keepOrder?: boolean
}
export interface TrueFalse extends Base {
  kind: 'tf'
  answer: boolean
}
export interface Multi extends Base {
  kind: 'multi'
  options: string[]
  answers: number[]
}
export interface Match extends Base {
  kind: 'match'
  pairs: [string, string][]
}
export interface Order extends Base {
  kind: 'order'
  /** items in the correct order */
  items: string[]
  /** a picture for each item, parallel to `items`: played in order as a stepper once the question is answered (#387) */
  frames?: VisualSpec[]
  /**
   * Steps whose order is a real constraint: [a, b] means items[a] must come before items[b]. Give these for a checklist
   * with independent steps, and any order that keeps them is right; leave it out and only `items` itself is right.
   */
  requires?: [number, number][]
}
export interface Fill extends Base {
  kind: 'fill'
  /** accepted answers (case/punctuation-insensitive) */
  accept?: string[]
  /** numeric answer with tolerance */
  numeric?: { value: number; tol?: number; unit?: string }
  /**
   * Keyword grading for an open "name one…" item, on top of `accept`: any rule whose stems all appear in the answer
   * passes (see gradeKeywords). Stems match at the start of a word; "a|b" inside a stem means either.
   */
  keywords?: string[][]
  placeholder?: string
}
export interface Hotspot extends Base {
  kind: 'hotspot'
  /** id of the part to find on the boat diagram */
  target: string
}

/** One numbered pin on a label-the-diagram question. */
export interface LabelPin {
  /** the diagram element it points at: a part id, a chart symbol, or a point of sail */
  id: string
  /** accepted labels, the display name first (matching is case, punctuation and plural insensitive) */
  accept: string[]
  /** what it is, shown for a pin the student missed */
  def?: string
  /** where the tip of the pin sits, in the diagram's own units (boat and sail diagrams) */
  x?: number
  y?: number
  /** which way the head of the pin hangs from its tip: -1 above, 1 below */
  dir?: 1 | -1
  /** the boat's heading in degrees, wind from 0 (points of sail) */
  heading?: number
}
export type LabelDiagram = 'boat' | 'sail' | 'rig' | 'symbols' | 'points' | 'dock' | 'directions' | 'wind' | 'deck' | 'rigfront' | 'sailplan' | 'furler' | 'sheetlead' | 'reef' | 'sailparts' | 'kit' | 'plate' | 'notice' | 'lights' | 'body' | 'sky' | 'flares' | 'anchors' | 'pfds'
export interface Label extends Base {
  kind: 'label'
  diagram: LabelDiagram
  /** numbered 1, 2, 3… in this order */
  pins: LabelPin[]
  /** the word bank, shuffled: every correct name plus a few near-miss extras */
  bank: string[]
  /** what the whole diagram is worth; the mock exam sets it, elsewhere it counts as one question */
  marks?: number
}

/**
 * "Name the N …": several typed blanks, answered in any order. `answers` holds one entry per blank, each the set of
 * accepted spellings for that blank (aliases, plurals and diacritics are handled by the grader). A typed answer can
 * fill only one blank, so naming the same thing twice scores once.
 */
export interface ListQ extends Base {
  kind: 'list'
  answers: string[][]
  /** what each blank is, for the hint and screen readers ("stay", "sail"); defaults to "answer" */
  noun?: string
  /** "Name any N of these": only this many blanks, each filled by a different entry of `answers`; default all of them */
  pick?: number
}

/** What a `set` question lets the student turn (see SetView): the boat's heading, the wind arrow, the jib sheet or the boat against its telltales, a time on the tide graph, or a length of anchor rode. */
export type SetFigure = 'pos' | 'wind' | 'trim' | 'tide' | 'scope'
/** Figure-specific settings of a `set` question. */
export interface SetScene {
  /** pos: the compass bearing the wind blows from (default 0, the top of the picture) */
  wind?: number
  /** trim: the boat's angle off the wind while the sheet is the control; sheet: the jib sheet's angle while the boat is the control */
  twa?: number
  sheet?: number
  /** trim: the control steers the boat (value = angle off the wind) instead of trimming the sheet (value = sheet angle) */
  steer?: boolean
  /** pos: leave the side the wind is on out of the readout and the spoken value until answered, because the side is what is asked (a change-of-tack question) */
  hideSide?: boolean
  /** tide and scope: charted depth at the spot, in feet */
  charted?: number
  /** scope: bow height above the water and the tide's rise, in feet, and the ratio the answer is worked from */
  bow?: number
  rise?: number
  ratio?: number
}
/**
 * "Set the figure": the student turns a control until the picture shows the answer, then checks it. The answer is a band
 * (`target`, inclusive), so a close answer counts: the figure's tolerance is part of the question, not the grader.
 * Angles (pos, wind) are compass degrees and wrap, so a band with min above max crosses north. Tide is minutes after
 * midnight PST, scope feet of rode, trim a sheet or course angle in degrees.
 */
export interface SetQ extends Base {
  kind: 'set'
  figure: SetFigure
  /** where the control starts */
  start: number
  target: { min: number; max: number; /** pos: the tack the band is on, for telling a student who ended on the other one */ side?: 'port' | 'starboard' }
  /** the answer in words, for the results: "Broad reach on starboard tack" */
  answer: string
  scene?: SetScene
}
export type Question = MCQ | TrueFalse | Multi | Match | Order | Fill | Hotspot | Label | ListQ | SetQ
export type BankItem = Question | (() => Question)

export interface Bank {
  items: BankItem[]
}
