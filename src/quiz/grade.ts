import type { Fill, Question } from './types'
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
  }
}
