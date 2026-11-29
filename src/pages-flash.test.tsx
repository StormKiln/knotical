// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import FlashHome, { FlashDeckPage } from './pages-flash'
import { getProgress, resetProgress } from './lib/progress'
import { sectionDeck } from './flash/decks'

beforeAll(() => {
  window.scrollTo = (() => {}) as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
beforeEach(() => resetProgress())
afterEach(() => {
  cleanup()
  resetProgress()
})

const sleep = () => new Promise(r => setTimeout(r, 80)) // the page ignores a second answer within a moment, so a card can't be answered twice

const at = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/cards" element={<FlashHome />} />
        <Route path="/cards/:id" element={<FlashDeckPage />} />
      </Routes>
    </MemoryRouter>,
  )

/** A deck small enough to be drawn whole in one session (the default size is 20). */
const N = sectionDeck('radio').length

describe('flashcards page', () => {
  it('lists every deck with its size', () => {
    at('/cards')
    expect(screen.getByRole('link', { name: /All sections/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: new RegExp(`VHF radio.*${N} cards`) })).toBeTruthy()
  })
  it('flips with Space, answers with the arrow keys, feeds the history and ends in a summary with a not-yet drill', async () => {
    const user = userEvent.setup()
    at('/cards/radio')
    expect(screen.getByText(/cards in this deck/).textContent).toContain(String(N))
    await user.click(screen.getByRole('button', { name: new RegExp(`^Start ${N} cards`) }))
    const card = () => document.querySelector('.fc-card')!
    expect(card().getAttribute('aria-pressed')).toBe('false')
    await user.keyboard(' ')
    expect(card().getAttribute('aria-pressed')).toBe('true')
    await user.keyboard('{ArrowLeft}') // not yet: the card comes back
    await sleep()
    expect(screen.getByText(new RegExp(`0 of ${N} done`))).toBeTruthy()
    for (let i = 0; i < 40 && !screen.queryByText(/Drill the/); i++) {
      await user.keyboard('{ArrowLeft}') // never knows any
      await sleep()
    }
    expect(screen.getByRole('button', { name: new RegExp(`Drill the ${N} not-yet cards`) })).toBeTruthy()
    const history = Object.entries(getProgress().history)
    expect(history.length).toBe(N)
    expect(history.every(([id, e]) => e.kind === 'card' && !e.lastOk && id.startsWith('radio:card:'))).toBe(true)
    await user.click(screen.getByRole('button', { name: new RegExp(`Drill the ${N}`) }))
    await sleep()
    await user.keyboard('2')
    expect(screen.getByText(new RegExp(`1 of ${N} done`))).toBeTruthy()
  })
  it('the 1 and 2 keys mark a card, and the buttons do too', async () => {
    const user = userEvent.setup()
    at('/cards/knots')
    await user.click(screen.getByRole('button', { name: /^Start/ }))
    await user.click(screen.getByRole('button', { name: /Knew it/ }))
    expect(Object.values(getProgress().history)[0].lastOk).toBe(true)
    await sleep()
    await user.keyboard('1')
    expect(Object.values(getProgress().history).some(e => !e.lastOk)).toBe(true)
  })
  it('arrowing through the Direction switch changes direction without grading the card (#306)', async () => {
    const user = userEvent.setup()
    at('/cards/knots')
    await user.click(screen.getByRole('button', { name: /^Start/ }))
    const term = screen.getByRole('radio', { name: 'Term → meaning' })
    term.focus()
    await user.keyboard('{ArrowRight}')
    await sleep()
    expect(screen.getByRole('radio', { name: 'Meaning → term' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText(/0 of \d+ done/)).toBeTruthy()
    expect(Object.keys(getProgress().history)).toHaveLength(0)
    // focus on nothing: the arrows still grade
    ;(document.activeElement as HTMLElement).blur()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByText(/1 of \d+ done/)).toBeTruthy()
  })
  it('an unknown deck is not found', () => {
    at('/cards/nope')
    expect(screen.getByText(/Off the chart/)).toBeTruthy()
  })
  it('deck sizes limit the session', async () => {
    const user = userEvent.setup()
    at('/cards/parts')
    expect(sectionDeck('parts').length).toBeGreaterThan(40)
    await user.click(screen.getByRole('radio', { name: '10' }))
    expect(screen.getByRole('button', { name: /^Start 10 cards/ })).toBeTruthy()
  })
})
