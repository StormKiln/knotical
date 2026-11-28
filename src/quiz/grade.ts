import type { Fill, Label, ListQ, Question } from './types'
import { PARTS } from '../content/parts'

/** Pure grading and answer-description functions, kept free of React so they can be tested directly. */

export function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // fold diacritics: "Sécurité" → "securite", not "s curit"
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9.\- ]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[. ]+|[. ]+$/g, '') // sentence punctuation, but keep the dot in "2.5"
    .replace(/^(the|a|an) /, '')
}

/** Ignore spaces and a trailing plural "s" ("sheets" = "sheet", "figure 8" ≠ "figure eight"). */
const squash = (x: string) => x.replace(/ /g, '').replace(/([^s])s$/, '$1')

export function gradeText(accept: readonly string[], typed: string): boolean {
  const g = normalize(typed)
  if (!g) return false
  return accept.some(a => {
    const n = normalize(a)
    return n !== '' && (n === g || squash(n) === squash(g))
  })
}

/** Pull the first number out of free text: "5 knots", "1,000", "−2.5", "1/2". */
export function parseNumber(raw: string): number | null {
  const s = raw.replace(/[−–]/g, '-').replace(/(\d),(?=\d{3}(\D|$))/g, '$1').replace(/(\d),(\d)/g, '$1.$2')
  const frac = s.match(/(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/)
  if (frac && +frac[2] !== 0) return +frac[1] / +frac[2]
  const m = s.match(/-?\d+(?:\.\d+)?|-?\.\d+/)
  return m ? parseFloat(m[0]) : null
}

export function gradeNumeric(numeric: NonNullable<Fill['numeric']>, typed: string): boolean {
  const n = parseNumber(typed)
  return n !== null && Math.abs(n - numeric.value) <= (numeric.tol ?? 0) + 1e-9
}

export function gradeFill(q: Fill, typed: string): boolean {
  if (q.numeric) return gradeNumeric(q.numeric, typed)
  return gradeText(q.accept ?? [], typed)
}

export function gradeMulti(answers: readonly number[], selected: ReadonlySet<number> | readonly number[]): boolean {
  const sel = new Set(selected)
  return sel.size === answers.length && answers.every(a => sel.has(a))
}

/** `pairs` maps left index to the index of the chosen entry in `rights` (the shuffled right column). */
export function gradeMatch(q: { pairs: [string, string][] }, rights: readonly string[], pairs: Readonly<Record<number, number>>): boolean {
  return q.pairs.every((p, i) => pairs[i] !== undefined && rights[pairs[i]] === p[1])
}

export function gradeOrder(correct: readonly string[], given: readonly string[]): boolean {
  return correct.length === given.length && correct.every((x, i) => x === given[i])
}

export function gradeTf(answer: boolean, pickedIndex: number): boolean {
  return (pickedIndex === 0) === answer
}

/** Share of the pins a student must get right for a label-the-diagram question to count as answered correctly. */
export const LABEL_PASS = 0.8

export interface LabelGrade {
  /** per pin, in pin order */
  right: boolean[]
  got: number
  total: number
  /** 0–1: the share of pins right, which is the partial credit */
  credit: number
}

/** Grade each pin on its own; `typed[i]` is what the student wrote against pin i (blank counts as wrong). */
export function gradeLabel(q: Pick<Label, 'pins'>, typed: readonly string[]): LabelGrade {
  const right = q.pins.map((p, i) => gradeText(p.accept, typed[i] ?? ''))
  const got = right.filter(Boolean).length
  return { right, got, total: q.pins.length, credit: q.pins.length ? got / q.pins.length : 0 }
}

export interface ListGrade {
  /** per typed blank, in the order typed: did it name a (so far unnamed) answer? */
  right: boolean[]
  /** per typed blank: the index of the answer it was matched to, or -1 */
  matched: number[]
  /** the answers nobody named, by index */
  missed: number[]
  got: number
  total: number
  credit: number
}

/**
 * Grade a typed list in any order. Each blank is matched to a different answer (a maximum matching, so an alias that
 * fits two answers never costs the student a point); a repeat of something already named scores nothing.
 */
/** How many blanks a list question has: `pick` of them for "name any N", otherwise one per answer. */
export const listBlanks = (q: Pick<ListQ, 'answers' | 'pick'>) => Math.min(q.pick ?? q.answers.length, q.answers.length)

export function gradeList(q: Pick<ListQ, 'answers' | 'pick'>, typed: readonly string[]): ListGrade {
  const fits = typed.map(t => q.answers.map(a => gradeText(a, t)))
  const owner = q.answers.map(() => -1) // answer index -> typed index
  const place = (t: number, seen: Set<number>): boolean => {
    for (let a = 0; a < q.answers.length; a++) {
      if (!fits[t][a] || seen.has(a)) continue
      seen.add(a)
      if (owner[a] === -1 || place(owner[a], seen)) {
        owner[a] = t
        return true
      }
    }
    return false
  }
  typed.forEach((_, t) => place(t, new Set()))
  const matched = typed.map((_, t) => owner.indexOf(t))
  const got = matched.filter(m => m !== -1).length
  const total = listBlanks(q)
  return { right: matched.map(m => m !== -1), matched, missed: owner.flatMap((o, a) => (o === -1 ? [a] : [])), got, total, credit: total ? got / total : 0 }
}

/** What counts as "correct" for the review history and the pass/miss colouring: enough of the pins right. */
export const labelPassed = (credit: number) => credit >= LABEL_PASS
/** A typed list counts as correct on the same footing as a label question: at least LABEL_PASS of the blanks. */
export const listPassed = labelPassed

/** Marks a question is worth: one, except a label-the-diagram question that carries more. */
export const marksOf = (q: Question) => (q.kind === 'label' ? (q.marks ?? 1) : 1)

/** Marks earned for an answer: all or nothing, or the share of pins right for a label question. */
export function earnedMarks(q: Question, a: { correct: boolean; credit?: number } | null | undefined) {
  if (!a) return 0
  return marksOf(q) * (a.credit ?? (a.correct ? 1 : 0))
}

/** Whole answer right: every pin for a label question. Anything less is shown for review. */
export const isPerfect = (a: { correct: boolean; credit?: number } | null | undefined) => !!a && (a.credit !== undefined ? a.credit >= 1 : a.correct)

export function answerText(q: Question): string {
  switch (q.kind) {
    case 'mcq':
      return q.options[q.answer]
    case 'tf':
      return q.answer ? 'True' : 'False'
    case 'multi':
      return q.answers.map(i => q.options[i]).join('\n')
    case 'match':
      return q.pairs.map(([a, b]) => `${a} → ${b}`).join('\n')
    case 'order':
      return q.items.join(' → ')
    case 'fill':
      return q.numeric ? `${q.numeric.value}${q.numeric.unit ? ' ' + q.numeric.unit : ''}` : (q.accept?.[0] ?? '')
    case 'hotspot':
      return PARTS.find(p => p.id === q.target)?.name ?? q.target
    case 'label':
      return q.pins.map((p, i) => `${i + 1}. ${p.accept[0]}`).join('\n')
    case 'list': {
      const all = q.answers.map(a => (a.length > 1 ? `${a[0]} (or ${a.slice(1).join(', ')})` : a[0])).join('\n')
      return listBlanks(q) < q.answers.length ? `Any ${listBlanks(q)} of:\n${all}` : all
    }
  }
}
