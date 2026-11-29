import { loadedSections } from '../content/load'
import type { Bank, Question } from './types'
import { normalize } from './grade'
import { recordAnswer } from '../lib/history'

/**
 * Stable question ids for the review history.
 *
 *   <section id>:<kind>:<hash>      e.g.  lights:mcq:1k3x9qa
 *
 * The hash is FNV-1a (32 bit, base 36) of the question's *identity text*:
 *   - `q.key` when the content author set one (glossary true/false generators do: their prompt varies per draw), otherwise
 *   - the prompt and the correct answer, both normalized (case, punctuation, diacritics, leading articles and
 *     whitespace folded away). For a fixed question numbers are part of the identity ("6–9 m" and "9–12 m" are
 *     different questions); for a generator's output (`q.gen`) every number is blanked to `#`, since the numbers are
 *     what the generator varies.
 *
 * What that buys:
 *   - Options are not hashed, so reshuffling, adding or rewording distractors keeps the id.
 *   - The explanation, lesson tag, picture and bank position are not hashed, so editing those, retagging a question to
 *     another lesson, or inserting new questions keeps ids.
 *   - A generator counts as one question per distinct wording/answer it can produce, numbers aside (the hotspot picker:
 *     one per part).
 *     A generator whose text is effectively unbounded (the forecast reader) sets `key` so it is one or two questions,
 *     not one per draw; the real-bank test fails if a generator needs this and has none.
 *   - The section id and kind are in the id, so the lesson is not: a question moved between lessons keeps its history,
 *     and the lesson is stored as metadata on the history entry instead.
 * Editing a question's prompt or its correct answer text makes a new question: the old entry is orphaned and is
 * pruned the next time the review deck is built. That is deliberate (a reworded question may test something else).
 */

const plain = (s: string) => normalize(s)
/** generators vary their numbers, so there the numbers are blanked: "depth 12 m" and "depth 7 m" are one question */
const blanked = (s: string) => normalize(s).replace(/\d+(?:\.\d+)?/g, '#')

function fnv1a(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}

/** The text of the correct answer, order-independent where the question is. */
function answerKey(q: Question, collapse: (s: string) => string): string {
  switch (q.kind) {
    case 'mcq':
      return collapse(q.options[q.answer] ?? '')
    case 'tf':
      return String(q.answer)
    case 'multi':
      return '' // "select all" generators draw a different subset each time; the prompt alone names the question
    case 'match':
      return q.pairs.map(p => `${collapse(p[0])}=${collapse(p[1])}`).sort().join('|')
    case 'order':
      return q.items.map(collapse).join('>')
    case 'fill':
      return q.numeric ? `${q.gen ? '#' : q.numeric.value}${q.numeric.unit ?? ''}` : collapse(q.accept?.[0] ?? '')
    case 'hotspot':
      return q.target
    case 'list':
      return q.answers.map(a => collapse(a[0])).sort().join('|') // order-free, like the question
    case 'set':
      return `${q.figure}:${q.gen ? '#' : `${q.target.min}-${q.target.max}`}`
    case 'label':
      return q.pins.map(p => p.id).join(',') // generators set `key`, so this only matters for a fixed diagram
  }
}

export function questionHash(q: Question): string {
  const collapse = q.gen ? blanked : plain
  return fnv1a(q.key ?? `${collapse(q.prompt)}\u0000${answerKey(q, collapse)}`)
}

/** Id of `q` within `sectionId`. */
export const questionIdIn = (sectionId: string, q: Question) => `${sectionId}:${q.kind}:${questionHash(q)}`

/**
 * Id of a flashcard: `<section id>:card:<hash of the normalized term>`. The term is the card's identity, so flipping the
 * direction, rewording the meaning or moving the card between decks keeps its history. Cards share the question
 * history under kind "card"; the review deck cannot ask them (see isCardId and quiz/review.ts).
 */
export const cardId = (sectionId: string, term: string) => `${sectionId}:card:${fnv1a(plain(term))}`

/** True for ids made by `cardId`. */
export const isCardId = (id: string) => /^[^:]+:card:[0-9a-z]+$/.test(id)

const sectionByBank = new WeakMap<Bank, string>()
/** The section whose bank `q` was drawn from, when known. */
export function sectionIdOf(q: Question): string | undefined {
  if (!q.source) return undefined
  let id = sectionByBank.get(q.source)
  if (!id) {
    id = loadedSections().find(s => s.bank === q.source)?.id
    if (id) sectionByBank.set(q.source, id)
  }
  return id
}

/** The history id and metadata for a question drawn from a section bank; null if it has no known section. */
export function questionRef(q: Question): { id: string; meta: { sec: string; lesson?: string; kind: string } } | null {
  const sec = sectionIdOf(q)
  if (!sec) return null
  return { id: questionIdIn(sec, q), meta: { sec, ...(q.lesson ? { lesson: q.lesson } : {}), kind: q.kind } }
}

/** Feed one answer to the review history. Questions with no known section (never the case for real banks) are skipped. */
export function recordQuestion(q: Question, correct: boolean) {
  const ref = questionRef(q)
  if (ref) recordAnswer(ref.id, ref.meta, correct)
}
