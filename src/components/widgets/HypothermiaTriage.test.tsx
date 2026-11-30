// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import HypothermiaTriage from './HypothermiaTriage'

afterEach(cleanup)

describe('HypothermiaTriage (#416)', () => {
  it('shows the consequence of a wrong pick, then clears on a right one', async () => {
    const u = userEvent.setup()
    render(<HypothermiaTriage />)
    expect(await screen.findByText(/casualty 1 of 3/)).toBeTruthy()
    const wrong = screen.getByRole('button', { name: /Warm their arms and legs/ })
    await u.click(wrong)
    expect(await screen.findByText(/sends cold blood from them back to the core/)).toBeTruthy()
    // a wrong pick keeps focus on its button, marked as used, rather than dropping it to the page
    expect(document.activeElement).toBe(wrong)
    expect(wrong.getAttribute('aria-disabled')).toBe('true')
    expect(screen.queryByText(/^Mild hypothermia: .*The lesson’s treatment:/)).toBeNull()
    await u.click(screen.getByRole('button', { name: /Give them a drink of alcohol/ }))
    expect(await screen.findByText(/blood vessels in the skin/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: /Get them out of the wind/ }))
    expect(await screen.findByText(/^Mild hypothermia: .*The lesson’s treatment:/)).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next casualty' }))
    expect(screen.getAllByRole('button', { name: /Get them out of the wind|Warm the core/ }).every(b => (b as HTMLButtonElement).disabled)).toBe(true)
  })

  it('works through all three casualties and can start again', async () => {
    const u = userEvent.setup()
    render(<HypothermiaTriage />)
    await u.click(screen.getByRole('button', { name: /Warm the core with warm objects/ }))
    await u.click(screen.getByRole('button', { name: 'Next casualty' }))
    expect(await screen.findByText(/casualty 2 of 3/)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Stopped shivering, confused' })).toBeTruthy()
    expect(document.activeElement).toBe(screen.getAllByRole('button')[0])
    await u.click(screen.getByRole('button', { name: /Give them a warm, sweet drink/ }))
    expect(await screen.findByText(/only once they’re fully alert/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: /Handle them very gently/ }))
    expect(await screen.findByText(/^Moderate to severe hypothermia: .*treatment for severe hypothermia:/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Next casualty' }))
    await u.click(screen.getByRole('button', { name: /Treat them as dead/ }))
    expect(await screen.findByText(/don’t give up on them/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: /Give rescue breathing/ }))
    expect(await screen.findByText(/1 of 3 right on the first pick/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Start again' }))
    expect(await screen.findByText(/casualty 1 of 3/)).toBeTruthy()
  })

  it('has no axe violations, at the start and after feedback', async () => {
    const u = userEvent.setup()
    const { container } = render(<HypothermiaTriage />)
    const run = async () => (await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
    expect(await run()).toEqual([])
    await u.click(screen.getByRole('button', { name: /Massage their limbs/ }))
    await u.click(screen.getByRole('button', { name: /Get them out of the wind/ }))
    expect(await run()).toEqual([])
  })
})
