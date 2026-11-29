// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { sectionById } from '.'
import { gradeFill, gradeList } from '../quiz/grade'
import type { Fill, ListQ, Question } from '../quiz/types'
import { ANCHOR_TYPES } from './terms'
import { HOLDING_QS } from './sectionsE'
import { sectionDeck } from '../flash/decks'
import { AnchorPicture, HoldingTable } from '../visuals/AnchorTypes'

/** Section VII Part B: anchor types, slide 9 and the deck quiz (#232). */
const fixed = () => sectionById('anchoring')!.bank.items.filter((i): i is Question => typeof i !== 'function')
const byKey = (k: string) => fixed().find(i => i.key === k)!

describe('anchor types (#232)', () => {
  it('has the deck’s five plus the mushroom, with slide 9’s holding', () => {
    expect(ANCHOR_TYPES.filter(a => a.deck).map(a => a.id)).toEqual(['fluke', 'plough', 'claw', 'kedge', 'grapnel'])
    const kedge = ANCHOR_TYPES.find(a => a.id === 'kedge')!
    expect(kedge.bottoms).toEqual({ mud: 'no', sand: 'no', weed: 'yes', rock: 'yes' })
    expect(ANCHOR_TYPES.find(a => a.id === 'claw')!.bottoms.rock).toBe('fair')
  })

  it('reads each holding question to exactly one of the deck’s anchors', () => {
    const deck = ANCHOR_TYPES.filter(a => a.deck)
    for (const h of HOLDING_QS) expect(deck.filter(h.test), h.prompt).toHaveLength(1)
  })

  it('Q2 “Name five types of anchor” grades type and brand names', () => {
    const q = byKey('deck7B:q2-types') as ListQ
    expect(q.lesson).toBe('types')
    expect(gradeList(q, ['Danforth', 'CQR', 'Bruce', 'Fisherman', 'grapnel']).credit).toBe(1)
    expect(gradeList(q, ['fluke', 'plow', 'claw', 'kedge', 'mushroom']).credit).toBe(1)
    expect(gradeList(q, ['Delta', 'plough', 'claw', 'kedge', 'grapnel']).got).toBe(4)
    expect(gradeList(q, ['rope', 'chain', 'shackle', 'cleat', 'boat']).got).toBe(0)
  })

  it('Q1 “four things to consider” grades the deck’s four and common wordings', () => {
    const q = byKey('deck7B:q1-anchorage') as ListQ
    expect(q.lesson).toBe('where')
    expect(gradeList(q, ['depth', 'bottom', 'obstructions', 'swing room']).credit).toBe(1)
    expect(gradeList(q, ['Water depth', 'Bottom type', 'Obstructions', 'Swinging room']).credit).toBe(1)
    expect(gradeList(q, ['shelter', 'holding ground', 'room to swing', 'tide range']).credit).toBe(1)
    expect(gradeList(q, ['pizza', 'sunshine', 'depth', 'depth']).got).toBe(1)
  })

  it('names the kedge in typed and multiple-choice items', () => {
    const kedge = fixed().filter(i => JSON.stringify(i).includes('Kedge (Fisherman)') || (i.kind === 'fill' && i.accept?.includes('kedge')))
    expect(kedge.length).toBeGreaterThanOrEqual(2)
    const f = fixed().find(i => i.prompt.startsWith('Name the traditional anchor')) as Fill
    for (const t of ['Fisherman', 'kedge', 'yachtsman anchor']) expect(gradeFill(f, t), t).toBe(true)
  })

  it('puts every anchor, the kedge included, in the flashcards with its picture', () => {
    const cards = sectionDeck('anchoring')
    expect(cards.map(c => c.term)).toContain('Kedge (Fisherman)')
    // the anchor cards; the deck also has picture-less ground tackle and scope cards since #276
    const anchors = cards.filter(c => c.termLabel === 'Anchor')
    expect(anchors).toHaveLength(ANCHOR_TYPES.length)
    expect(anchors.every(c => c.picture?.type === 'visual')).toBe(true)
  })

  it('draws each anchor with an accessible name, and the table reads by text', async () => {
    for (const a of ANCHOR_TYPES) {
      const { unmount } = render(<AnchorPicture id={a.id} label={`${a.name} anchor`} />)
      expect(screen.getByRole('img', { name: `${a.name} anchor` })).toBeTruthy()
      unmount()
    }
    render(<HoldingTable />)
    expect(screen.getByRole('table', { name: /where each anchor holds/i })).toBeTruthy()
    expect(screen.getByRole('rowheader', { name: /Kedge \(Fisherman\)/ })).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Rock' }))
    expect(screen.getByText(/Rock: Claw \(Bruce\) \(fair\), Kedge \(Fisherman\), Grapnel\./)).toBeTruthy()
  })
})
