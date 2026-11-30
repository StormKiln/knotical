// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import DutySorter, { dealDuties } from './DutySorter'
import { CREW_DUTIES, DUTY_PAIRS, SKIPPER_DUTIES, type Duty } from '../../content/terms'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** jsdom has no layout: put the card over the deck and the two piles side by side below it, so dnd-kit has places to drop on. */
function layOut() {
  const box = (left: number, top: number, width: number, height: number) => ({ x: left, y: top, left, top, width, height, right: left + width, bottom: top + height, toJSON: () => ({}) })
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    if (this.classList.contains('ds-pile')) return this.classList.contains('ds-skipper') ? box(0, 200, 150, 150) : box(170, 200, 150, 150)
    if (this.classList.contains('ds-card-drag')) return box(100, 0, 120, 120)
    return box(0, 0, 1000, 1000)
  })
}
const card = () => screen.getByRole('button', { name: /Duty\s*\d of 4/ })

const byId = (id: string) => [...SKIPPER_DUTIES, ...CREW_DUTIES].find(d => d.id === id)!
const fixedDeal = (): Duty[] => ['navigate', 'assistNav', 'decide', 'helm'].map(byId)

describe('Skipper or crew? duty sorter (#226)', () => {
  it('deals every sound-alike pair, plus two more for each side', () => {
    for (let i = 0; i < 20; i++) {
      const deal = dealDuties()
      expect(deal).toHaveLength(DUTY_PAIRS.length * 2 + 4)
      expect(new Set(deal.map(d => d.id)).size).toBe(deal.length)
      for (const [s, c] of DUTY_PAIRS) expect(deal.some(d => d.id === s) && deal.some(d => d.id === c)).toBe(true)
      expect(deal.filter(d => d.who === 'skipper')).toHaveLength(DUTY_PAIRS.length + 2)
    }
  })

  it('sorting each card to the right pile reaches the full score', async () => {
    const u = userEvent.setup()
    render(<DutySorter deal={fixedDeal} />)
    for (const d of fixedDeal()) {
      expect(screen.getByText(d.text)).toBeTruthy()
      await u.click(screen.getByRole('button', { name: d.who === 'skipper' ? /^Skipper/ : /^Crew/ }))
    }
    expect(screen.getByText(/first time/).textContent).toContain('4 of 4')
    expect(screen.getByRole('list', { name: /Skipper’s pile: 2 duties/ })).toBeTruthy()
    expect(screen.getByRole('list', { name: /Crew’s pile: 2 duties/ })).toBeTruthy()
  })

  it('rejects a wrong pile with its reason, and counts it as a second try', async () => {
    const u = userEvent.setup()
    render(<DutySorter deal={fixedDeal} />)
    await u.click(screen.getByRole('button', { name: /^Crew/ }))
    expect(screen.getByText(/Not the crew’s/)).toBeTruthy()
    expect(screen.getByText(byId('navigate').why, { exact: false })).toBeTruthy()
    // still the same card
    expect(screen.getByText('1 of 4')).toBeTruthy()
    await u.click(screen.getByRole('button', { name: /^Skipper/ }))
    expect(screen.getByText(/✓ Skipper/)).toBeTruthy()
    expect(screen.getByText('2 of 4')).toBeTruthy()
  })

  it('sorts from the keyboard: S or ← for skipper, C or → for crew, and deals again', async () => {
    const u = userEvent.setup()
    render(<DutySorter deal={fixedDeal} />)
    screen.getByRole('button', { name: /^Skipper/ }).focus()
    await u.keyboard('s')
    await u.keyboard('c')
    await u.keyboard('{ArrowLeft}')
    await u.keyboard('{ArrowRight}')
    expect(screen.getByText(/first time/).textContent).toContain('4 of 4')
    await u.click(screen.getByRole('button', { name: 'Sort again' }))
    expect(screen.getByText('1 of 4')).toBeTruthy()
  })

  it('picks the card up with space and drops it on a pile with ← or →, announcing each step (#434)', async () => {
    layOut()
    const u = userEvent.setup()
    render(<DutySorter deal={fixedDeal} />)
    // fixedDeal: navigate (skipper), assistNav (crew), decide (skipper), helm (crew)
    card().focus()
    await u.keyboard(' ')
    await vi.waitFor(() => expect(document.body.textContent).toContain(`Picked up “${byId('navigate').text}”`), { timeout: 5000 })
    await u.keyboard('{ArrowLeft}')
    await vi.waitFor(() => expect(document.body.textContent).toContain('Over the Skipper pile.'), { timeout: 5000 })
    await u.keyboard(' ')
    await vi.waitFor(() => expect(screen.getByText('2 of 4')).toBeTruthy(), { timeout: 5000 })
    expect(document.body.textContent).toContain('Dropped on the Skipper pile.')
    expect(screen.getByText(/✓ Skipper/)).toBeTruthy()
    expect(screen.getByRole('list', { name: /Skipper’s pile: 1 duty/ })).toBeTruthy()
    // the second card belongs to the crew, and the keyboard is already on it (the first is still fading out for a moment)
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: /Duty\s*2 of 4/ })), { timeout: 5000 })
    await u.keyboard(' ')
    await u.keyboard('{ArrowRight}')
    await u.keyboard(' ')
    await vi.waitFor(() => expect(screen.getByText('3 of 4')).toBeTruthy(), { timeout: 5000 })
    expect(screen.getByRole('list', { name: /Crew’s pile: 1 duty/ })).toBeTruthy()
  })

  it('a drop on the wrong pile is turned away with its reason, and the card stays (#434)', async () => {
    layOut()
    const u = userEvent.setup()
    render(<DutySorter deal={fixedDeal} />)
    card().focus()
    await u.keyboard(' ')
    await u.keyboard('{ArrowRight}')
    await u.keyboard(' ')
    await vi.waitFor(() => expect(screen.getByText(/Not the crew’s/)).toBeTruthy(), { timeout: 5000 })
    expect(screen.getByText('1 of 4')).toBeTruthy()
  })

  it('escape puts the card back without sorting it, and ← → do not sort while it is held (#434)', async () => {
    layOut()
    const u = userEvent.setup()
    render(<DutySorter deal={fixedDeal} />)
    card().focus()
    await u.keyboard(' ')
    await u.keyboard('{ArrowLeft}')
    // still held: nothing has been sorted yet
    expect(screen.getByText('1 of 4')).toBeTruthy()
    await u.keyboard('{Escape}')
    await vi.waitFor(() => expect(document.body.textContent).toContain('Cancelled. The card is back in the deck.'), { timeout: 5000 })
    expect(screen.getByText('1 of 4')).toBeTruthy()
    expect(screen.getByRole('list', { name: /Skipper’s pile: 0 duties/ })).toBeTruthy()
    // the quick keys still work once it has been put down
    await u.keyboard('{ArrowLeft}')
    expect(screen.getByText('2 of 4')).toBeTruthy()
  })

  it('keeps keyboard focus on the deck as cards are sorted, finished and dealt again (#434)', async () => {
    const u = userEvent.setup()
    render(<DutySorter deal={fixedDeal} />)
    card().focus()
    // a wrong pile leaves the same card, still focused
    await u.keyboard('c')
    expect(document.activeElement).toBe(card())
    for (const n of [2, 3, 4]) {
      await u.keyboard(fixedDeal()[n - 2].who === 'skipper' ? 's' : 'c')
      await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: new RegExp(`Duty\\s*${n} of 4`) })), { timeout: 5000 })
    }
    await u.keyboard('c')
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Sort again' })), { timeout: 5000 })
    await u.keyboard('{Enter}')
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: /Duty\s*1 of 4/ })), { timeout: 5000 })
  })

  it('leaves focus alone when a pile is tapped', async () => {
    const u = userEvent.setup()
    render(<DutySorter deal={fixedDeal} />)
    const skipper = screen.getByRole('button', { name: /^Skipper/ })
    await u.click(skipper)
    await new Promise(r => requestAnimationFrame(r))
    expect(document.activeElement).toBe(skipper)
  })

  it('names the card by its visible text, so voice control can say what it sees (#434)', () => {
    render(<DutySorter deal={fixedDeal} />)
    expect(card().hasAttribute('aria-label')).toBe(false)
    expect(card().textContent).toBe(`Duty 1 of 4${byId('navigate').text}Whose job?`)
  })

  it('has no axe violations, with a card and when finished', async () => {
    const u = userEvent.setup()
    const { container } = render(<DutySorter deal={fixedDeal} />)
    const run = async () => (await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
    expect(await run()).toEqual([])
    for (const d of fixedDeal()) await u.click(screen.getByRole('button', { name: d.who === 'skipper' ? /^Skipper/ : /^Crew/ }))
    expect(await run()).toEqual([])
  })
})
