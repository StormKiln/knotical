// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DutySorter, { dealDuties } from './DutySorter'
import { CREW_DUTIES, DUTY_PAIRS, SKIPPER_DUTIES, type Duty } from '../../content/terms'

afterEach(cleanup)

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
})
