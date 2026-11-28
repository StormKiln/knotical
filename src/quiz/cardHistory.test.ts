import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { recordAnswer, getItemHistory, dueItems, weakItems, nextDue } from '../lib/history'
import { getProgress, resetProgress } from '../lib/progress'
import { buildReviewDeck, questionForId } from './review'
import { cardId } from './itemId'
import { SECTIONS } from '../content'
import { resolve } from './helpers'
import { questionIdIn } from './itemId'

const DAY = 86_400_000
beforeEach(() => resetProgress())
afterEach(() => resetProgress())

describe('flashcard answers in the shared history', () => {
  const id = cardId('buoys', 'Fairway buoy')
  it('are stored, but never due and not askable', () => {
    recordAnswer(id, { sec: 'buoys', lesson: 'lateral', kind: 'card' }, false, Date.now() - 5 * DAY)
    expect(getItemHistory(id)?.kind).toBe('card')
    expect(dueItems()).toEqual([])
    expect(weakItems(10)).toEqual([])
    expect(nextDue()).toBeUndefined()
    expect(questionForId(id)).toBeUndefined()
  })
  it('the review deck skips card ids without forgetting them', () => {
    const sec = SECTIONS[0]
    const q = resolve(sec.bank.items.find(i => typeof i !== 'function')!)
    const qid = questionIdIn(sec.id, q)
    recordAnswer(id, { sec: 'buoys', kind: 'card' }, false, Date.now() - 5 * DAY)
    recordAnswer(qid, { sec: sec.id, kind: q.kind }, false, Date.now() - 5 * DAY)
    // pass the card first in the due list, as if it were due
    const entries = [
      { id, entry: getProgress().history[id], dueDay: 0, overdueDays: 5 },
      { id: qid, entry: getProgress().history[qid], dueDay: 0, overdueDays: 5 },
    ]
    const deck = buildReviewDeck(entries, 10)
    expect(deck.questions).toHaveLength(1)
    expect(deck.retired).toEqual([])
    expect(getItemHistory(id)).toBeDefined()
  })
})
