import { pick, sample, shuffle, coin } from '../lib/random'
import type { Bank, BankItem, MCQ, Multi, Question, Fill } from './types'
import type { VisualSpec } from '../visuals/spec'

/** Multiple choice with the correct answer first in `options`; shuffled at build time. */
export function mc(prompt: string, correct: string, wrong: string[], explain?: string, visual?: VisualSpec): MCQ {
  return { kind: 'mcq', prompt, options: [correct, ...wrong], answer: 0, explain, visual }
}

export function tf(prompt: string, answer: boolean, explain?: string, visual?: VisualSpec): Question {
  return { kind: 'tf', prompt, answer, explain, visual }
}

export function multi(prompt: string, correct: string[], wrong: string[], explain?: string): Multi {
  return {
    kind: 'multi',
    prompt,
    options: [...correct, ...wrong],
    answers: correct.map((_, i) => i),
    explain,
  }
}

export function fill(prompt: string, accept: string[], explain?: string, placeholder?: string): Fill {
  return { kind: 'fill', prompt, accept, explain, placeholder }
}

export function num(prompt: string, value: number, unit: string, explain?: string, tol = 0.05): Fill {
  return { kind: 'fill', prompt, numeric: { value, tol, unit }, explain }
}

/**
 * A "select all that apply" built from random subsets of true and false statements,
 * so the same question looks different every time.
 */
export function multiFrom(prompt: string, truths: string[], falsehoods: string[], explain?: string) {
  return (): Question => {
    const nt = Math.min(truths.length, 2 + Math.floor(Math.random() * 2))
    const nf = Math.min(falsehoods.length, 5 - nt)
    return multi(prompt, sample(truths, nt), sample(falsehoods, nf), explain)
  }
}

/**
 * Turn a glossary into many randomized question styles:
 * term → definition, definition → term, fill-in-the-term, matching, and true/false pairs.
 */
export function glossary(entries: [string, string][], opts: { noun?: string; fillable?: boolean; groups?: string[][] } = {}): BankItem[] {
  const noun = opts.noun ?? 'term'
  const defOf = (t: string) => entries.find(e => e[0] === t)![1]
  /** terms that overlap in meaning are never used as each other's wrong answers */
  const related = (a: string, b: string) => (opts.groups ?? []).some(g => g.includes(a) && g.includes(b))
  const items: BankItem[] = []
  for (const [term, def] of entries) {
    items.push(() => {
      const others = entries.filter(e => e[0] !== term && !related(e[0], term))
      const style = Math.floor(Math.random() * (opts.fillable === false ? 3 : 4))
      if (style === 0) {
        return mc(`Which ${noun} matches this description?\n“${def}”`, term, sample(others, 3).map(e => e[0]))
      }
      if (style === 1) {
        return mc(`What is meant by “${term}”?`, def, sample(others, 3).map(e => e[1]))
      }
      if (style === 2) {
        const truth = coin()
        const shown = truth ? def : pick(others)[1]
        return tf(`True or false: “${term}” means ${lowerFirst(shown)}`, truth, truth ? undefined : `“${term}” means ${lowerFirst(def)}`)
      }
      return fill(`Name the ${noun}: ${def}`, [term, ...aliases(term)], undefined, `Type the ${noun}`)
    })
  }
  // matching rounds
  if (entries.length >= 4) {
    for (let i = 0; i < Math.ceil(entries.length / 6); i++) {
      items.push(() => {
        let picks = sample(entries, 4)
        for (let i = 0; i < 20 && picks.some((p, j) => picks.some((q, k) => k > j && related(p[0], q[0]))); i++) picks = sample(entries, 4)
        return { kind: 'match', prompt: `Match each ${noun} to its meaning.`, pairs: picks.map(([t]) => [t, defOf(t)] as [string, string]) }
      })
    }
  }
  return items
}

function lowerFirst(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, '') + '.'
}

/** Split “A / B” or “A (B)” terms into extra accepted spellings. */
function aliases(term: string): string[] {
  const out: string[] = []
  const paren = term.match(/^(.*?)\s*\((.*?)\)$/)
  if (paren) out.push(paren[1], paren[2])
  if (term.includes('/')) out.push(...term.split('/').map(s => s.trim()))
  return out
}

export function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9.\- ]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^(the|a|an) /, '')
    .trim()
}

function shuffleOptions(q: Question): Question {
  if (q.kind === 'mcq') {
    const order = shuffle(q.options.map((_, i) => i))
    return { ...q, options: order.map(i => q.options[i]), answer: order.indexOf(q.answer) }
  }
  if (q.kind === 'multi') {
    const order = shuffle(q.options.map((_, i) => i))
    return { ...q, options: order.map(i => q.options[i]), answers: q.answers.map(a => order.indexOf(a)) }
  }
  return q
}

export function resolve(item: BankItem): Question {
  return shuffleOptions(typeof item === 'function' ? item() : item)
}

export function buildQuiz(banks: Bank[], n: number): Question[] {
  const all = banks.flatMap(b => b.items)
  return sample(all, Math.min(n, all.length)).map(resolve)
}

/** Draw evenly across banks (for the mock exam). */
export function buildExam(banks: Bank[], n: number): Question[] {
  const per = Math.max(1, Math.floor(n / banks.length))
  const picked: BankItem[] = []
  for (const b of banks) picked.push(...sample(b.items, per))
  const rest = shuffle(banks.flatMap(b => b.items).filter(i => !picked.includes(i)))
  while (picked.length < n && rest.length) picked.push(rest.pop()!)
  return shuffle(picked).map(resolve)
}
