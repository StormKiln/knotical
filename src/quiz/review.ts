import { loadedSection } from '../content/load'
import { forgetItems } from '../lib/history'
import type { DueItem } from '../lib/history'
import { resolve, retryQuestions } from './helpers'
import { isCardId, questionIdIn } from './itemId'
import type { BankItem, Question } from './types'
import type { Section } from '../content/types'

/**
 * Turning history ids back into askable questions.
 *
 * A history entry stores only an id. Fixed bank items are found by hashing them. Generators produce a different
 * question each call, so each is sampled until it stops producing new ids, and every distinct id it can produce is recorded; to ask an
 * id, the generator is re-rolled a few times for a fresh variant of it, falling back to the question seen while indexing. The index for a section is built the first time it is needed and cached.
 */

/** Stop sampling a generator after this many draws in a row that add nothing new to the section's index. */
const PATIENCE = 20
const MAX_DRAWS = 400
const ROLLS = 12

interface Index {
  /** every id the section's items can produce, with the item and one question it produced */
  items: Map<string, { item: BankItem; sample: Question }>
}

const cache = new Map<string, Index>()

function indexSection(section: Section): Index {
  const hit = cache.get(section.id)
  if (hit) return hit
  const items: Index['items'] = new Map()
  for (const item of section.bank.items) {
    let stale = 0
    for (let i = 0; i < (typeof item === 'function' ? MAX_DRAWS : 1) && stale < PATIENCE; i++) {
      try {
        const q = resolve(item)
        const id = questionIdIn(section.id, q)
        if (items.has(id)) stale++
        else {
          stale = 0
          items.set(id, { item, sample: q })
        }
      } catch {
        break
      }
    }
  }
  const idx = { items }
  cache.set(section.id, idx)
  return idx
}

/** The question with its options reshuffled. */
const retryOne = (q: Question): Question => retryQuestions([{ ...q, origin: undefined }])[0]

/** A fresh, askable version of the question with this id, or undefined if no bank item produces it any more. */
export function questionForId(id: string): Question | undefined {
  if (isCardId(id)) return undefined // flashcards share the history but are not questions
  // the review page loads every section before it builds a deck
  const sec = loadedSection(id.split(':')[0])
  if (!sec) return undefined
  const hit = indexSection(sec).items.get(id)
  if (!hit) return undefined
  // re-roll a generator for fresh wording or numbers; fall back to the question seen while indexing
  if (typeof hit.item === 'function') {
    for (let i = 0; i < ROLLS; i++) {
      const q = resolve(hit.item)
      if (questionIdIn(sec.id, q) === id) return { ...q, source: sec.bank, origin: hit.item }
    }
  }
  return { ...retryOne(hit.sample), source: sec.bank, origin: hit.item }
}

export interface Deck {
  questions: Question[]
  /** ids that no question produces any more (content was edited), already removed from the history */
  retired: string[]
}

/**
 * Build a review deck from due items, in priority order, up to `n` questions. Items that no longer resolve are
 * forgotten (reworded or removed content), so the due count does not carry ghosts.
 */
export function buildReviewDeck(due: DueItem[], n: number): Deck {
  const questions: Question[] = []
  const retired: string[] = []
  for (const d of due) {
    if (questions.length >= n) break
    if (isCardId(d.id)) continue // not askable here, but not retired either: it is still a live flashcard
    const q = questionForId(d.id)
    if (q) questions.push(q)
    else retired.push(d.id)
  }
  if (retired.length) forgetItems(retired)
  return { questions, retired }
}

/** Test hook: drop the cached indexes. */
export const clearReviewIndex = () => cache.clear()
