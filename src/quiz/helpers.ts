import { sample, shuffle, coin, pick } from '../lib/random'
import type { Bank, BankItem, ListQ, MCQ, Multi, Question, Fill } from './types'
import { aliasesOf, normalize } from './grade'
import { ascendingOrder } from './ordered'
import { PARTS, type Part } from '../content/parts'
import type { VisualSpec } from '../visuals/spec'

/** Multiple choice with the correct answer first in `options`; shuffled at build time. */
const lessonOf = new WeakMap<BankItem, string>()

/** Tag bank items with the lesson that teaches them, so a missed question links straight to it. */
export function inLesson(lesson: string, items: BankItem[]): BankItem[] {
  return items.map(it => {
    const tagged: BankItem = typeof it === 'function' ? () => ({ ...it(), lesson }) : { ...it, lesson }
    lessonOf.set(tagged, lesson)
    return tagged
  })
}

/** The lesson a bank item is tagged for, read without generating the question (#296). */
export const lessonTag = (item: BankItem): string | undefined => lessonOf.get(item) ?? (typeof item === 'function' ? undefined : item.lesson)

/** Options are fragments, not sentences (#359): one final full stop is dropped, but not an abbreviation's ("etc.", "approx."). */
const noStop = (o: string) => (/[^.]\.$/.test(o) && !/\b(etc|approx|e\.g|i\.e|vs|max|min)\.$/i.test(o) ? o.slice(0, -1) : o)

export function mc(prompt: string, correct: string, wrong: string[], explain?: string, visual?: VisualSpec): MCQ {
  return { kind: 'mcq', prompt, options: [correct, ...wrong].map(noStop), answer: 0, explain, visual }
}

/**
 * The buttons already say True and False, so a "True or false:" lead-in is dropped, and an explanation always opens
 * with the verdict (#359).
 */
export function tf(prompt: string, answer: boolean, explain?: string, visual?: VisualSpec): Question {
  const bare = prompt.replace(/^true or false:\s*/i, '')
  const stated = bare === prompt ? prompt : bare.charAt(0).toUpperCase() + bare.slice(1)
  const verdict = explain && !/^(true|false)\b/i.test(explain) ? `${answer ? 'True' : 'False'}. ${explain}` : explain
  return { kind: 'tf', prompt: stated, answer, explain: verdict, visual }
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

/**
 * "Name the three …": typed blanks answered in any order. Each entry of `answers` is one blank's accepted spellings
 * (first = the display name); the number of blanks is `answers.length`. `noun` names what each blank holds.
 *   list('Name the three kinds of standing rigging.', [['forestay'], ['backstay'], ['shrouds', 'shroud']], 'why…', { noun: 'stay or wire' })
 */
export function list(prompt: string, answers: string[][], explain?: string, opts: { noun?: string; key?: string; visual?: VisualSpec; pick?: number } = {}): ListQ {
  return { kind: 'list', prompt, answers, explain, noun: opts.noun, key: opts.key, visual: opts.visual, pick: opts.pick }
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

type Entry = [term: string, def: string]

const key = (term: string) => normalize(term).replace(/s$/, '')

/** Diagram category per term, from parts.ts, plus the extra glossary terms that are not on the diagram. */
const TERM_GROUP: Record<string, Part['group']> = (() => {
  const m: Record<string, Part['group']> = {}
  for (const p of PARTS) m[key(p.name.replace(' (corner)', ''))] = p.group
  const extra: Record<Part['group'], string[]> = {
    sail: ['Jib', 'Storm jib', 'Spinnaker', 'Slides', 'Roller reefing', 'Roller furling', 'Cunningham', 'Headsail (foresail)', 'Kite', 'Working jib', 'Hanked-on headsail', 'Reefing', 'Head cringle', 'Partial battens', 'Cunningham cringle', 'Reef cringles (grommets)', 'Foil', 'Furling drum', 'Furling line', 'Swivel', 'Boltrope', 'Jib sheet'],
    rig: ['Running rigging', 'Standing rigging', 'Upper shrouds', 'Lower shrouds', 'Stemhead fitting', 'Foretriangle', 'Masthead rig', 'Fractional rig'],
    hull: ['Beam', 'Ballast'],
    deck: ['Self-bailing cockpit', 'Wheel', 'Spring line', 'Breast line', 'Anchor locker', 'Bow roller', 'Hatch', 'Lazarette', 'Sole', 'Cockpit drains'],
  }
  for (const [g, terms] of Object.entries(extra)) for (const t of terms) m[key(t)] ??= g as Part['group']
  return m
})()

/** Pairs of terms students commonly mix up: the best distractors for each other. */
const NEAR_MISSES = [
  ['jib', 'genoa', 'storm jib', 'spinnaker', 'mainsail'],
  ['sheets', 'halyards', 'topping lift', 'boom vang', 'outhaul', 'cunningham'],
  ['shrouds', 'forestay', 'backstay', 'standing rigging', 'running rigging'],
  ['luff', 'leech', 'foot'],
  ['head', 'tack', 'clew'],
  ['bow', 'stern'],
  ['rudder', 'tiller', 'wheel', 'keel'],
  ['mast', 'boom', 'spreader'],
  ['cleat', 'winch', 'fairlead', 'shackle'],
  ['pulpit', 'pushpit', 'stanchions', 'lifelines', 'toe rail'],
  ['stern', 'transom'],
  ['hatch', 'companionway', 'lazarette', 'anchor locker'],
  ['upper shrouds', 'lower shrouds', 'spreader'],
  ['stemhead fitting', 'chainplate', 'tang', 'turnbuckle'],
  ['sole', 'deck', 'cockpit drains'],
  ['bow roller', 'pulpit', 'fairlead'],
  ['ballast', 'keel', 'beam'],
  ['ahead', 'forward', 'amidships', 'abeam'],
  ['astern', 'aft'],
  ['foredeck', 'cockpit', 'cabin'],
  ['telltales', 'shroud telltales'],
  ['spring line', 'breast line'],
  ['roller reefing', 'jiffy (slab) reefing', 'roller furling'],
  ['hanks', 'slides', 'cringles', 'reef points'],
  ['gooseneck', 'boom vang', 'turnbuckle', 'chainplate', 'tang'],
  ['cockpit', 'self-bailing cockpit', 'cabin', 'companionway'],
  ['hull', 'deck', 'keel'],
  ['battens', 'telltales'],
  ['genoa', 'working jib', 'storm jib', 'spinnaker', 'kite'],
  ['foil', 'furling drum', 'swivel', 'furling line', 'boltrope'],
  ['head cringle', 'cunningham cringle', 'reef cringles (grommets)', 'partial battens'],
  ['masthead rig', 'fractional rig', 'foretriangle'],
].map(g => g.map(key))

const STOP = new Set(['the', 'and', 'that', 'with', 'from', 'used', 'which', 'when', 'into', 'your', 'for', 'are', 'its', 'this', 'each', 'than', 'also', 'such'])
const words = (s: string) => new Set(normalize(s).split(' ').filter(w => w.length > 3 && !STOP.has(w)).map(w => w.replace(/s$/, '')))

/** How plausible `b` is as a wrong answer for `a`: same category, known near-miss, shared vocabulary. */
function closeness(a: Entry, b: Entry, topics: readonly string[][] = []): number {
  let score = 0
  if (topics.some(g => g.includes(a[0]) && g.includes(b[0]))) score += 6
  const ga = TERM_GROUP[key(a[0])]
  const gb = TERM_GROUP[key(b[0])]
  if (ga && gb) score += ga === gb ? 4 : -2
  if (NEAR_MISSES.some(g => g.includes(key(a[0])) && g.includes(key(b[0])))) score += 6
  const wa = words(a[0] + ' ' + a[1])
  let shared = 0
  for (const w of words(b[0] + ' ' + b[1])) if (wa.has(w)) shared++
  return score + Math.min(shared, 3) * 1.5
}

/** `n` distractors for `entry`: mostly the closest candidates, with enough randomness to vary between quizzes. */
export function pickDistractors(entry: Entry, candidates: Entry[], n: number, field: 0 | 1, opts: { avoid?: ReadonlySet<string>; topics?: string[][] } = {}): string[] {
  const own = normalize(entry[field])
  // an option that shares a word with the stem points at itself, so it goes last unless every option does (#353)
  const clash = (c: Entry) => (opts.avoid?.size && [...words(c[field])].some(w => opts.avoid!.has(w)) ? -20 : 0)
  const ranked = candidates
    .filter(c => normalize(c[field]) !== own)
    .map(c => ({ c, s: closeness(entry, c, opts.topics) + clash(c) + Math.random() * 2.5 }))
    .sort((x, y) => y.s - x.s)
  const out: string[] = []
  const seen = new Set([own])
  for (const { c } of ranked) {
    const k = normalize(c[field])
    if (seen.has(k)) continue
    seen.add(k)
    out.push(c[field])
    if (out.length === n) break
  }
  return out
}

const MASK_STOP = new Set(['the', 'and', 'for', 'are', 'its', 'with', 'from', 'that', 'this', 'your', 'you', 'not', 'but', 'any', 'all', 'can', 'may'])
/** Words too common to count as giving away a multi-word name ("bearing away", "port side"). */
const MASK_COMMON = new Set(['away', 'over', 'boat', 'sail', 'side', 'line', 'part', 'when', 'what', 'into', 'onto', 'than'])
/** A crude stem, so "gudgeons", "reefing" and "reef" meet: -ing, -es and -s come off. */
const stemOf = (w: string) => {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3).replace(/([^aeiou])\1$/, '$1')
  if (/(ch|sh|x|ss|z)es$/.test(w)) return w.slice(0, -2)
  return /[^s]s$/.test(w) ? w.slice(0, -1) : w
}
const wordsOf = (s: string) => normalize(s).split(' ').filter(w => w.length >= 3 && !MASK_STOP.has(w))

/**
 * Hide the answer inside its own question (#354): the words of each of `names` (the term and its spellings) that
 * `text` uses become "…". A one-word name is hidden wherever it appears; of a longer name, the distinctive words
 * (4+ letters, not "away" or "side") and any whole phrase. The shared alias table is hidden only where its whole
 * phrase is written out, so "the floor of the cockpit" still reads as a question about the sole. `strict` hides the
 * common words too, for a stem whose options would otherwise share one with the answer alone.
 */
export function maskTerm(text: string, names: readonly string[], strict = false): string {
  const norm = ` ${normalize(text)} `
  const hide = new Set<string>()
  const hidePhrase = (n: string) => {
    if (norm.includes(` ${normalize(n)} `)) for (const w of wordsOf(n)) hide.add(stemOf(w))
  }
  for (const n of names) {
    const ws = wordsOf(n)
    if (ws.length === 1) hide.add(stemOf(ws[0]))
    else for (const w of ws) if (w.length >= 4 && (strict || !MASK_COMMON.has(w))) hide.add(stemOf(w))
    hidePhrase(n)
    for (const a of aliasesOf(n)) hidePhrase(a)
  }
  if (!hide.size) return text
  return text.replace(/[A-Za-z0-9’']+/g, w => (hide.has(stemOf(normalize(w))) ? '…' : w)).replace(/…(?:[ \-–/]+…)+/g, '…')
}

/** The first sentence of a long definition: a true/false statement should not be a reading task (#363). */
const lead = (def: string) => (def.length > 120 ? (def.match(/^.{40,}?[a-z)]\.(?=\s+[A-Z])/)?.[0] ?? def) : def)

/** How a glossary asks, in each style. The wording varies per draw; the question (its `key`) is always the term (#378). */
const DEF_TO_TERM: ((noun: string, def: string) => string)[] = [
  (n, d) => `Which ${n} matches this description?\n“${d}”`,
  (n, d) => `Read the description and choose the ${n} it fits.\n“${d}”`,
  (n, d) => `“${d}”\nWhich ${n} is this?`,
  (_, d) => `Which of these is described as follows?\n“${d}”`,
]
const TERM_TO_DEF: ((term: string) => string)[] = [
  t => `What is meant by “${t}”?`,
  t => `Which statement best describes “${t}”?`,
  t => `“${t}” refers to which of these?`,
  t => `How would you explain “${t}” to a new crew member?`,
]
const TRUE_FALSE: ((term: string, statement: string) => string)[] = [
  (t, s) => `“${t}” means ${s}`,
  (t, s) => `A new sailor says “${t}” means ${s}`,
  (t, s) => `A crewmate tells you “${t}” means ${s}`,
]
const NAME_IT: ((noun: string, def: string) => string)[] = [
  (n, d) => `Name the ${n}: ${d}`,
  (n, d) => `What is the ${n} for this? ${d}`,
  (n, d) => `Type the name of the ${n} described here: ${d}`,
  (n, d) => `${d} What is this ${n} called?`,
]

/**
 * Turn a glossary into many randomized question styles:
 * term → definition, definition → term, fill-in-the-term, matching, and true/false pairs.
 * Wrong answers are drawn from the same category and near-miss terms, not at random.
 * `opts.aliases` maps a term to extra spellings the typed (fill) version accepts (see SAIL_ALIASES in terms.ts).
 * `opts.topics` lists terms about one topic: they are each other's preferred wrong answers (#363).
 * No style hands over the answer: a typed prompt or a "which term" stem hides the term's words, and a style that
 * would show them (a definition that uses its own term) is skipped; wrong answers that share a word with the stem
 * come last (#353, #354).
 * Every item it returns, in every style, carries its own explanation.
 */
export function glossary(entries: [string, string][], opts: { noun?: string; fillable?: boolean; groups?: string[][]; topics?: string[][]; aliases?: Record<string, string[]> } = {}): BankItem[] {
  const noun = opts.noun ?? 'term'
  const defOf = (t: string) => entries.find(e => e[0] === t)![1]
  /** terms that overlap in meaning are never used as each other's wrong answers */
  const related = (a: string, b: string) => (opts.groups ?? []).some(g => g.includes(a) && g.includes(b))
  const items: BankItem[] = []
  for (const entry of entries) {
    const [term, def] = entry
    const why = `“${term}” means ${lowerFirst(def)}`
    const answers = [term, ...aliases(term), ...(opts.aliases?.[term] ?? [])]
    const hidden = maskTerm(def, answers)
    const hiddenStrict = maskTerm(def, answers, true)
    /** the definition uses a word of its own term, so only a style that hides it can ask about this entry */
    const leaks = hiddenStrict !== def
    const id = (style: string) => `${style}:${key(noun)}:${key(term)}`
    items.push(() => {
      const others = entries.filter(e => e[0] !== term && !related(e[0], term))
      const styles: number[] = []
      if (others.length >= 2) styles.push(0)
      if (others.length >= 2 && !leaks) styles.push(1)
      if (others.length >= 1 && !leaks) styles.push(2)
      if (opts.fillable !== false) styles.push(3)
      const style = styles.length ? pick(styles) : 0
      const topics = opts.topics
      if (style === 0 && others.length >= 2) {
        const options = pickDistractors(entry, others, 3, 0, { avoid: words(hiddenStrict), topics })
        return { ...mc(pick(DEF_TO_TERM)(noun, hiddenStrict), term, options, why), key: id('g0') }
      }
      if (style === 1 && others.length >= 2) {
        return { ...mc(pick(TERM_TO_DEF)(term), def, pickDistractors(entry, others, 3, 1, { avoid: words(term), topics }), why), key: id('g1') }
      }
      if (style === 2 && others.length >= 1) {
        const wrong = coin() ? pickDistractors(entry, others, 3, 1, { avoid: words(term), topics })[0] : undefined
        // the statement shown varies per draw, but it is one question about this term
        return { ...tf(pick(TRUE_FALSE)(term, lowerFirst(lead(wrong ?? def))), wrong === undefined, why), key: `tf:${key(term)}` }
      }
      return { ...fill(pick(NAME_IT)(noun, hidden), answers, `${term}: ${sentence(def)}`, `Type the ${noun}`), key: id('g3') }
    })
  }
  // matching rounds
  if (entries.length >= 4) {
    for (let i = 0; i < Math.ceil(entries.length / 6); i++) {
      items.push(() => {
        let picks = sample(entries, 4)
        for (let i = 0; i < 20 && picks.some((p, j) => picks.some((q, k) => k > j && related(p[0], q[0]))); i++) picks = sample(entries, 4)
        // the four terms drawn vary; the round (its position in this glossary) is the question
        return { kind: 'match', key: `match:${noun}:${i}:${key(entries[0][0])}`, prompt: `Match each ${noun} to its meaning.`, pairs: picks.map(([t]) => [t, defOf(t).replace(/\.$/, '')] as [string, string]), explain: picks.map(([t]) => `${t}: ${sentence(defOf(t))}`).join(' ') }
      })
    }
  }
  return items
}

/** End a definition with a full stop unless it already has terminal punctuation. */
const sentence = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`)

/** Lower-case a sentence start for mid-sentence use, leaving acronyms and proper nouns ("VHF", "CPR") alone. */
function lowerFirst(s: string) {
  const first = s.split(/\s/)[0]
  const keep = /^[A-Z]{2,}/.test(first) || /^[A-Z][a-z]*[A-Z]/.test(first)
  return (keep ? s.charAt(0) : s.charAt(0).toLowerCase()) + s.slice(1).replace(/\.$/, '') + '.'
}

/** Split “A / B” or “A (B)” terms into extra accepted spellings. */
function aliases(term: string): string[] {
  const out: string[] = []
  const paren = term.match(/^(.*?)\s*\((.*?)\)$/)
  if (paren) out.push(paren[1], paren[2])
  if (term.includes('/')) out.push(...term.split('/').map(s => s.trim()))
  if (!paren && term.includes('(')) out.push(term.replace(/\s*\(.*?\)\s*/g, ' ').trim())
  return out
}

function shuffleOptions(q: Question): Question {
  if (q.kind === 'mcq') {
    if (q.keepOrder) return q
    const order = ascendingOrder(q.options) ?? shuffle(q.options.map((_, i) => i))
    return { ...q, options: order.map(i => q.options[i]), answer: order.indexOf(q.answer) }
  }
  if (q.kind === 'multi') {
    const order = shuffle(q.options.map((_, i) => i))
    return { ...q, options: order.map(i => q.options[i]), answers: q.answers.map(a => order.indexOf(a)) }
  }
  return q
}

export function resolve(item: BankItem): Question {
  return shuffleOptions(typeof item === 'function' ? { ...item(), gen: true } : item)
}

/**
 * A fresh version of each missed question for a retry round: generator items are re-rolled (a new scenario of
 * the same kind), fixed items keep their text with the options reshuffled.
 */
export function retryQuestions(missed: Question[]): Question[] {
  return missed.map(q => {
    if (!q.origin) return shuffleOptions(q)
    const fresh = resolve(q.origin)
    return { ...fresh, source: q.source, origin: q.origin }
  })
}

/** Identity of a question for de-duplication: the same prompt, picture and answer material. */
export function questionKey(q: Question): string {
  let body = ''
  switch (q.kind) {
    case 'mcq':
    case 'multi':
      body = [...q.options].map(normalize).sort().join('|')
      break
    case 'match':
      body = q.pairs.map(p => p.join('=')).sort().join('|')
      break
    case 'order':
      body = q.items.join('>')
      break
    case 'hotspot':
      body = q.target
      break
    case 'label':
      body = q.pins.map(p => p.id).sort().join(',')
      break
    case 'list':
      body = q.answers.map(a => normalize(a[0])).sort().join('|') + (q.pick ? `#${q.pick}` : '')
      break
    case 'fill':
      body = JSON.stringify([q.accept, q.numeric])
      break
    case 'tf':
      break
  }
  return `${q.kind}#${normalize(q.prompt)}#${body}#${q.visual ? JSON.stringify(q.visual) : ''}`
}

/** Next question from `pool` that is not already in `seen`; generators can land on an earlier question by chance. */
function drawDistinct(pool: BankItem[], bank: Bank, seen: Set<string>): Question | undefined {
  while (pool.length) {
    const item = pool.pop()!
    const q = resolve(item)
    const k = questionKey(q)
    if (seen.has(k)) continue
    seen.add(k)
    return { ...q, source: bank, origin: item }
  }
}

const labelItems = new WeakMap<BankItem, boolean>()
/** Is this bank item a label-the-diagram question? A generator is called once to find out (its kind never varies). */
export function isLabelItem(item: BankItem): boolean {
  let is = labelItems.get(item)
  if (is === undefined) {
    is = (typeof item === 'function' ? item() : item).kind === 'label'
    labelItems.set(item, is)
  }
  return is
}

/** A pool to draw from, and the bank its questions are credited to (a whole bank, or one lesson's items of it). */
interface Group {
  bank: Bank
  items: BankItem[]
}

/** Round-robin over groups, so no group gets a second question until every group that can has had its first. */
function drawRoundRobin(groups: Group[], n: number, seen = new Set<string>()): Question[] {
  let active = groups.map(g => ({ bank: g.bank, pool: shuffle(g.items) }))
  const out: Question[] = []
  while (out.length < n && active.length) {
    for (const p of shuffle(active)) {
      if (out.length >= n) break
      const q = drawDistinct(p.pool, p.bank, seen)
      if (q) out.push(q)
      else active = active.filter(x => x !== p)
    }
  }
  return out
}

/**
 * A bank split by lesson tag: one group per lesson, plus one for any untagged items, so a draw that round-robins
 * over the groups reaches every lesson before any lesson gets a second question (#276).
 */
function lessonGroups(bank: Bank, skip?: (item: BankItem) => boolean): Group[] {
  const byLesson = new Map<string, BankItem[]>()
  for (const [lesson, items] of tagged(bank)) {
    const keep = skip ? items.filter(i => !skip(i)) : items
    if (keep.length) byLesson.set(lesson, keep)
  }
  return [...byLesson.values()].map(items => ({ bank, items }))
}

/**
 * A section quiz: `n` questions round-robin across the lessons of every bank, so small lessons are asked about as
 * often as big ones instead of being drowned by a lesson with a large generated pool (#276).
 */
export function buildQuiz(banks: Bank[], n: number): Question[] {
  return shuffle(drawRoundRobin(banks.flatMap(b => lessonGroups(b)), n))
}

const taggedCache = new WeakMap<Bank, Map<string, BankItem[]>>()

/** The bank's items by lesson tag ('' for untagged), from the tags inLesson recorded: no question is generated. */
function tagged(bank: Bank): Map<string, BankItem[]> {
  let byLesson = taggedCache.get(bank)
  if (!byLesson) {
    byLesson = new Map()
    for (const item of bank.items) {
      const lesson = lessonTag(item) ?? ''
      byLesson.set(lesson, [...(byLesson.get(lesson) ?? []), item])
    }
    taggedCache.set(bank, byLesson)
  }
  return byLesson
}

/** The bank's items tagged for `lessonId`. */
function itemsForLesson(bank: Bank, lessonId: string): BankItem[] {
  return tagged(bank).get(lessonId) ?? []
}

/** How many questions the lesson's check will ask, without building them (the check shows it before Start). */
export const lessonCheckSize = (bank: Bank, lessonId: string, n = 3) => Math.min(n, itemsForLesson(bank, lessonId).length)

/**
 * The end-of-lesson "check yourself": up to `n` questions from the items tagged for that lesson, favouring a
 * mix of question styles. Hotspots are left out (they need the full-size diagram). Not a scored quiz.
 */
export function buildLessonCheck(bank: Bank, lessonId: string, n = 3): Question[] {
  const pool = shuffle(itemsForLesson(bank, lessonId))
  const seen = new Set<string>()
  const kinds = new Set<string>()
  const out: Question[] = []
  const skipped: Question[] = []
  for (const item of pool) {
    if (out.length >= n) break
    const q = resolve(item)
    const k = questionKey(q)
    if (q.kind === 'hotspot' || q.kind === 'label' || seen.has(k)) continue
    seen.add(k)
    if (kinds.has(q.kind)) skipped.push({ ...q, source: bank, origin: item })
    else {
      kinds.add(q.kind)
      out.push({ ...q, source: bank, origin: item })
    }
  }
  // not enough different styles: top up with the repeats
  for (const q of skipped) if (out.length < n) out.push(q)
  return shuffle(out)
}

/** Mock exams this long or longer include one label-the-diagram question, as the paper does. */
export const EXAM_LABEL_MIN = 40
/** The marks that label question is worth (the paper gives its numbered diagram several). */
export const EXAM_LABEL_MARKS = 5

/**
 * Draw evenly across banks (for the mock exam): every bank gives within one question of every other.
 * An exam of EXAM_LABEL_MIN or more holds exactly one label-the-diagram question, worth EXAM_LABEL_MARKS, which takes
 * the place of an ordinary question from its own bank so the sections stay balanced. Shorter exams hold none.
 */
const hotspotItems = new WeakMap<BankItem, boolean>()
/** Tap-the-part questions: good practice, but the written exam has none, so mock exams leave them out. */
export function isHotspotItem(item: BankItem): boolean {
  let is = hotspotItems.get(item)
  if (is === undefined) {
    is = (typeof item === 'function' ? item() : item).kind === 'hotspot'
    hotspotItems.set(item, is)
  }
  return is
}

const diagramOf = new WeakMap<BankItem, string>()
/** Every label item, grouped by the diagram it draws, so each diagram is equally likely whichever bank holds it. */
function labelPool(banks: Bank[]) {
  const byDiagram = new Map<string, { bank: Bank; item: BankItem; diagram: string }[]>()
  for (const bank of banks)
    for (const item of bank.items.filter(isLabelItem)) {
      let d = diagramOf.get(item)
      if (d === undefined) {
        const q = typeof item === 'function' ? item() : item
        d = q.kind === 'label' ? q.diagram : 'other'
        diagramOf.set(item, d)
      }
      byDiagram.set(d, [...(byDiagram.get(d) ?? []), { bank, item, diagram: d }])
    }
  return [...byDiagram.values()]
}

/** The bank item a mock exam's label question comes from: a diagram chosen uniformly, then one of its items. */
export function pickExamLabel(banks: Bank[]): { bank: Bank; item: BankItem; diagram: string } | undefined {
  const group = pick(labelPool(banks))
  return group && pick(group)
}

/**
 * How many of `n` questions each bank gets, in proportion to its weight (largest remainder), with at least one each
 * when there are enough questions to go round. Exported for the tests.
 */
export function apportion(weights: number[], n: number): number[] {
  const total = weights.reduce((a, b) => a + b, 0)
  if (!total) return weights.map(() => 0)
  const target = weights.map(w => (n * w) / total)
  const q = target.map(Math.floor)
  const order = shuffle(target.map((_, i) => i)).sort((a, b) => target[b] - q[b] - (target[a] - q[a]))
  for (let left = n - q.reduce((a, b) => a + b, 0), k = 0; left > 0; left--, k++) q[order[k % order.length]]++
  if (n >= weights.filter(w => w > 0).length)
    for (let i = 0; i < q.length; i++)
      if (weights[i] > 0 && q[i] === 0) {
        // take one from the bank furthest over its target
        let j = -1
        for (let k = 0; k < q.length; k++) if (q[k] > 1 && (j < 0 || q[k] - target[k] > q[j] - target[j])) j = k
        if (j < 0) break
        q[j]--
        q[i]++
      }
  return q
}

/**
 * A mock exam. Each bank's share is in proportion to how many lessons it has (so a 7-lesson section gets about
 * three times the questions of a 2-lesson one, #276), and within a bank the questions go round its lessons. Label
 * and tap-the-part items are left out of the draw; an exam of EXAM_LABEL_MIN or more then gets one label question
 * in place of an ordinary question from the label's own bank.
 */
export function buildExam(banks: Bank[], n: number): Question[] {
  const skip = (item: BankItem) => isLabelItem(item) || isHotspotItem(item)
  const groups = banks.map(b => lessonGroups(b, skip))
  const quota = apportion(
    groups.map(g => g.length),
    n,
  )
  const seen = new Set<string>()
  const qs = groups.flatMap((g, i) => drawRoundRobin(g, quota[i], seen))
  // a bank that ran short (too few distinct items) is topped up from the rest, still lesson by lesson
  if (qs.length < n) qs.push(...drawRoundRobin(groups.flat(), n - qs.length, seen))
  if (n >= EXAM_LABEL_MIN) {
    const chosen = pickExamLabel(banks)
    const label = chosen && drawDistinct([chosen.item], chosen.bank, new Set(qs.map(questionKey)))
    if (label && label.kind === 'label') {
      const from = qs.flatMap((q, i) => (q.source === chosen.bank ? [i] : []))
      const marked = { ...label, marks: EXAM_LABEL_MARKS }
      if (from.length) qs[pick(from)] = marked
      else qs.push(marked) // only when its own bank gave nothing, which a full-size exam never does
    }
  }
  return shuffle(qs)
}
