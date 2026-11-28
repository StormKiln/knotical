import type { Card } from './decks'

/**
 * The state of one flashcard session, as pure functions (no React, no storage).
 *
 * The queue holds the cards still to show. "Knew it" settles a card. "Not yet" puts it back RETRY_GAP cards later
 * (sooner than a card you have not seen, but not straight away), up to MAX_RETRIES times; after that it stays in the
 * "not yet" pile for the summary. A card's outcome is its last answer.
 */

export const RETRY_GAP = 3
export const MAX_RETRIES = 2

export interface QueueItem {
  card: Card
  /** how many times this card has already been sent back */
  retries: number
}

export interface Session {
  queue: QueueItem[]
  /** cards in the session (each counted once) */
  total: number
  /** card id -> whether its last answer was "knew it" */
  outcome: Record<string, boolean>
  /** every answer given, including repeats of the same card */
  answers: number
}

export const startSession = (cards: readonly Card[]): Session => ({ queue: cards.map(card => ({ card, retries: 0 })), total: cards.length, outcome: {}, answers: 0 })

export const currentCard = (s: Session): Card | undefined => s.queue[0]?.card
export const isDone = (s: Session) => s.queue.length === 0

/** Answer the current card. "Not yet" with retries left sends it back; otherwise it leaves the queue. */
export function answerCard(s: Session, knew: boolean): Session {
  const [head, ...rest] = s.queue
  if (!head) return s
  const outcome = { ...s.outcome, [head.card.id]: knew }
  const again = !knew && head.retries < MAX_RETRIES
  const queue = again ? [...rest.slice(0, RETRY_GAP), { card: head.card, retries: head.retries + 1 }, ...rest.slice(RETRY_GAP)] : rest
  return { ...s, queue, outcome, answers: s.answers + 1 }
}

/** Cards finished with (no longer in the queue). */
export const settledCount = (s: Session) => s.total - new Set(s.queue.map(q => q.card.id)).size

export interface Summary {
  known: Card[]
  notYet: Card[]
}

/** The finished (or abandoned) session, in the order the cards were first dealt. */
export function summarize(s: Session, dealt: readonly Card[]): Summary {
  const known: Card[] = []
  const notYet: Card[] = []
  for (const c of dealt) {
    if (s.outcome[c.id] === true) known.push(c)
    else if (s.outcome[c.id] === false) notYet.push(c)
  }
  return { known, notYet }
}
