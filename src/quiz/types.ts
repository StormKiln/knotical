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
}
export interface Fill extends Base {
  kind: 'fill'
  /** accepted answers (case/punctuation-insensitive) */
  accept?: string[]
  /** numeric answer with tolerance */
  numeric?: { value: number; tol?: number; unit?: string }
  placeholder?: string
}
export interface Hotspot extends Base {
  kind: 'hotspot'
  /** id of the part to find on the boat diagram */
  target: string
}

export type Question = MCQ | TrueFalse | Multi | Match | Order | Fill | Hotspot
export type BankItem = Question | (() => Question)

export interface Bank {
  items: BankItem[]
}
