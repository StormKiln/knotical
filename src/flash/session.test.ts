import { describe, expect, it } from 'vitest'
import { MAX_RETRIES, RETRY_GAP, answerCard, currentCard, isDone, settledCount, startSession, summarize } from './session'
import type { Card } from './decks'

const card = (n: number): Card => ({ id: `parts:card:${n}`, sec: 'parts', term: `t${n}`, meaning: `m${n}` })
const deck = Array.from({ length: 8 }, (_, i) => card(i))

describe('flashcard session', () => {
  it('"knew it" settles the card', () => {
    let s = startSession(deck.slice(0, 2))
    s = answerCard(s, true)
    expect(currentCard(s)?.id).toBe(deck[1].id)
    expect(settledCount(s)).toBe(1)
    s = answerCard(s, true)
    expect(isDone(s)).toBe(true)
    expect(summarize(s, deck.slice(0, 2)).known).toHaveLength(2)
  })
  it('"not yet" returns the card sooner, RETRY_GAP cards later', () => {
    let s = startSession(deck)
    s = answerCard(s, false)
    expect(s.queue[RETRY_GAP].card.id).toBe(deck[0].id)
    expect(settledCount(s)).toBe(0)
  })
  it('a card on a short queue comes back at the end', () => {
    let s = startSession(deck.slice(0, 2))
    s = answerCard(s, false)
    expect(s.queue.map(q => q.card.id)).toEqual([deck[1].id, deck[0].id])
  })
  it('gives up after MAX_RETRIES and leaves the card in the not-yet pile', () => {
    const one = deck.slice(0, 1)
    let s = startSession(one)
    for (let i = 0; i <= MAX_RETRIES; i++) s = answerCard(s, false)
    expect(isDone(s)).toBe(true)
    expect(s.answers).toBe(MAX_RETRIES + 1)
    expect(summarize(s, one)).toEqual({ known: [], notYet: one })
  })
  it('the last answer decides the outcome', () => {
    const one = deck.slice(0, 1)
    let s = startSession(one)
    s = answerCard(s, false)
    s = answerCard(s, true)
    expect(summarize(s, one)).toEqual({ known: one, notYet: [] })
  })
  it('answering an empty session changes nothing', () => {
    const s = startSession([])
    expect(answerCard(s, true)).toBe(s)
  })
})
