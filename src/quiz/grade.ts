import type { Fill, Label, ListQ, Question, SetQ } from './types'
import { PARTS } from '../content/parts'
import { norm } from '../visuals/sailing'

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

/** The forms a typed answer is compared in: spaces ignored, and a trailing plural "s" or "es" dropped ("winches" = "winch", "figure 8" ≠ "figure eight"). */
const squashes = (x: string) => {
  const t = x.replace(/ /g, '')
  const out = new Set([t])
  if (/[^s]s$/.test(t)) out.add(t.slice(0, -1))
  if (/(ch|sh|x|z|ss)es$/.test(t)) out.add(t.slice(0, -2))
  return out
}
const sameAnswer = (a: string, b: string) => a === b || [...squashes(a)].some(x => squashes(b).has(x))

/**
 * Shared synonym table (#351, #368): `of` is a name a question may accept, `also` are other ways a student correctly
 * writes it (the short headword, the everyday name, the course's own variant). One direction on purpose: "run" counts
 * where "running" is asked, but "tacking" does not count where the corner of a sail ("tack") is asked.
 */
interface Alias {
  of: string
  also: string[]
}
const alias = (of: string, ...also: string[]): Alias => ({ of, also })
/** Both names are the same thing: each is accepted wherever the other is. */
const same = (a: string, b: string, ...more: string[]): Alias[] => [a, b, ...more].map((x, i, all) => alias(x, ...all.filter((_, j) => j !== i)))

export const ALIASES: Alias[] = [
  // headwords of the sailing terms (terms.ts), where the stem asks for the -ing form but the course says "run", "tack"...
  alias('running', 'run'),
  alias('reaching', 'reach'),
  alias('tacking', 'tack', 'coming about', 'going about'),
  alias('gybing', 'gybe'),
  alias('luffing', 'luff'),
  alias('beating', 'beat'),
  alias('heading up', 'head up'),
  alias('bearing away', 'bear away'),
  alias('heading', 'course', 'course steered', 'intended course'),
  ...same('close hauled', 'beating', 'beat', 'close hauled sailing'),
  ...same('in irons', 'irons', 'stuck in irons'),
  alias('in irons', 'head to wind'),
  // parts of the boat and rig (parts.ts)
  ...same('forestay', 'headstay', 'jibstay'),
  ...same('genoa', 'genny'),
  ...same('pushpit', 'stern pulpit', 'rear pulpit'),
  ...same('spreader', 'spreaders', 'crosstree', 'crosstrees', 'cross trees'),
  ...same('jiffy slab reefing', 'slab reefing', 'jiffy reefing', 'slab reef', 'jiffy reef'),
  ...same('sole', 'cockpit sole', 'cockpit floor'),
  ...same('roller furling', 'furler', 'roller furler', 'furling', 'headsail furler'),
  // sibling sails (#368): a definition of a headsail that covers a family accepts its members
  alias('jib', 'working jib', 'storm jib'),
  alias('reefing', 'roller reefing', 'jiffy slab reefing', 'slab reefing', 'jiffy reefing'),
  alias('roller reefing', 'roller furling', 'furling'),
]

const ALIAS_INDEX = (() => {
  const m = new Map<string, Set<string>>()
  for (const { of, also } of ALIASES) {
    const k = normalize(of)
    const set = m.get(k) ?? new Set<string>()
    for (const a of also) set.add(normalize(a))
    m.set(k, set)
  }
  return m
})()

/** The other spellings the shared table accepts where `answer` is asked (normalized). */
export const aliasesOf = (answer: string): string[] => [...(ALIAS_INDEX.get(normalize(answer)) ?? [])]

export function gradeText(accept: readonly string[], typed: string): boolean {
  const g = normalize(typed)
  if (!g) return false
  const ns = accept.map(normalize).filter(n => n !== '')
  if (ns.some(n => sameAnswer(n, g))) return true
  return ns.some(n => [...(ALIAS_INDEX.get(n) ?? [])].some(a => sameAnswer(a, g)))
}

/**
 * Keyword grading for open "name one…" items (#350): `rules` is a list of alternatives, and a typed answer passes when
 * it satisfies any one of them. A rule is a list of required stems, all of which must appear (each at the start of a
 * word); within a stem, "a|b" means either ("arm$" is the whole word; a leading "!" means the stem must NOT appear), and "a>b" means a then, later, b. ['alarm|alert|warn'] needs one of those words; ['rais|sound', 'alarm'] needs both.
 */
export function gradeKeywords(rules: readonly (readonly string[])[], typed: string): boolean {
  const g = normalize(typed)
  if (!g) return false
  const esc = (x: string) => x.trim().toLowerCase().replace(/[.*+?^${}()[\]\\]/g, '\\$&')
  // a trailing $ on a stem means the whole word: 'arm$' fits "arm" but not "armpit"
  const alts = (x: string) => `(?:${x.split('|').map(a => (a.trim().endsWith('$') ? `${esc(a.trim().slice(0, -1))}(?= |$)` : esc(a))).join('|')})`
  // "a>b": a word starting with a, then later a word starting with b ("warm>cold" fits "warm air over cold water", not the reverse)
  const hasStem = (stem: string) => new RegExp(`(^| )${stem.split('>').map(alts).join('.* ')}`).test(g)
  return rules.some(rule => rule.length > 0 && rule.every(st => (st.startsWith('!') ? !hasStem(st.slice(1)) : hasStem(st))))
}

const UNITS: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, half: 0.5, quarter: 0.25 }
const UNICODE_FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 }

/** Number words: "three", "twenty-five", "one and a half", "a quarter". Sums the first run of them; null if there is none. */
function parseWords(raw: string): number | null {
  const toks = raw.toLowerCase().replace(/-/g, ' ').match(/[a-z]+/g) ?? []
  let total = 0
  let found = false
  for (const t of toks) {
    if (t in UNITS) {
      total += UNITS[t]
      found = true
    } else if (found && ['and', 'a', 'an'].includes(t)) continue
    else if (found) break
  }
  return found ? total : null
}

/** Pull the first number out of free text: "5 knots", "1,000", "−2.5", "1/2", "½", "-½", "three", "twenty-five", "a quarter". */
export function parseNumber(raw: string): number | null {
  const s = raw.replace(/[−–]/g, '-').replace(/(\d),(?=\d{3}(\D|$))/g, '$1').replace(/(\d),(\d)/g, '$1.$2')
  const uf = s.match(/(-)?\s*(\d+)?\s*([½¼¾⅓⅔])/)
  if (uf) return (uf[1] ? -1 : 1) * ((uf[2] ? +uf[2] : 0) + UNICODE_FRACTIONS[uf[3]])
  const frac = s.match(/(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/)
  if (frac && +frac[2] !== 0) return +frac[1] / +frac[2]
  const m = s.match(/-?\d+(?:\.\d+)?|-?\.\d+/)
  if (m) return parseFloat(m[0])
  return parseWords(s)
}

export function gradeNumeric(numeric: NonNullable<Fill['numeric']>, typed: string): boolean {
  const n = parseNumber(typed)
  return n !== null && Math.abs(n - numeric.value) <= (numeric.tol ?? 0) + 1e-9
}

export function gradeFill(q: Fill, typed: string): boolean {
  if (q.numeric) return gradeNumeric(q.numeric, typed)
  return gradeText(q.accept ?? [], typed) || (!!q.keywords && gradeKeywords(q.keywords, typed))
}

export function gradeMulti(answers: readonly number[], selected: ReadonlySet<number> | readonly number[]): boolean {
  const sel = new Set(selected)
  return sel.size === answers.length && answers.every(a => sel.has(a))
}

/** Partial credit for a select-all question (#371), the label rule: (right picks − wrong picks) / right answers, never below 0. */
export function multiCredit(answers: readonly number[], selected: ReadonlySet<number> | readonly number[]): number {
  const sel = new Set(selected)
  const right = answers.filter(a => sel.has(a)).length
  const wrong = sel.size - right
  return answers.length ? Math.max(0, right - wrong) / answers.length : 0
}

/** `pairs` maps left index to the index of the chosen entry in `rights` (the shuffled right column). */
export function gradeMatch(q: { pairs: [string, string][] }, rights: readonly string[], pairs: Readonly<Record<number, number>>): boolean {
  return q.pairs.every((p, i) => pairs[i] !== undefined && rights[pairs[i]] === p[1])
}

/**
 * An order question is right when `given` is the listed order, or, where the question lists `requires` (pairs of
 * indexes into `correct`: the first must come before the second), any order that keeps every one of those constraints.
 */
export function gradeOrder(correct: readonly string[], given: readonly string[], requires?: readonly (readonly [number, number])[]): boolean {
  if (correct.length !== given.length) return false
  if (!requires?.length) return correct.every((x, i) => x === given[i])
  if (new Set(given).size !== given.length || !correct.every(x => given.includes(x))) return false
  return requires.every(([a, b]) => given.indexOf(correct[a]) < given.indexOf(correct[b]))
}

/** Is each row of an order answer in a place the constraints allow? Used to colour the rows once marked. */
export function orderRowsOk(correct: readonly string[], given: readonly string[], requires?: readonly (readonly [number, number])[]): boolean[] {
  if (!requires?.length) return given.map((x, i) => correct[i] === x)
  const bad = new Set<string>()
  for (const [a, b] of requires) if (given.indexOf(correct[a]) > given.indexOf(correct[b])) bad.add(correct[a]).add(correct[b])
  return given.map(x => !bad.has(x))
}

/** Angles (a heading, a wind arrow) wrap round the compass, so their band may cross north (min above max). */
export const setCircular = (figure: SetQ['figure']) => figure === 'pos' || figure === 'wind'
type SetBand = Pick<SetQ, 'figure' | 'target'>
/** Is the value the student set inside the accepted band (inclusive)? */
export function gradeSet(q: SetBand, value: number): boolean {
  const { min, max } = q.target
  if (setCircular(q.figure)) return norm(value - min) <= norm(max - min) + 1e-9
  return value >= min - 1e-9 && value <= max + 1e-9
}
/** The middle of the band: where the figure springs to when the answer is revealed. */
export function setCentre(q: SetBand): number {
  const { min, max } = q.target
  return setCircular(q.figure) ? norm(min + norm(max - min) / 2) : (min + max) / 2
}
/** How far outside the band the value is, signed (negative towards `min`, positive towards `max`); 0 when inside. */
export function setMiss(q: SetBand, value: number): number {
  if (gradeSet(q, value)) return 0
  if (!setCircular(q.figure)) return value < q.target.min ? value - q.target.min : value - q.target.max
  const toMin = norm(value - q.target.min + 180) - 180 // -180..180, negative: before the band
  const toMax = norm(value - q.target.max + 180) - 180
  return Math.abs(toMin) <= Math.abs(toMax) ? toMin : toMax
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
    case 'set':
      return q.answer
    case 'list': {
      const all = q.answers.map(a => (a.length > 1 ? `${a[0]} (or ${a.slice(1).join(', ')})` : a[0])).join('\n')
      return listBlanks(q) < q.answers.length ? `Any ${listBlanks(q)} of:\n${all}` : all
    }
  }
}
