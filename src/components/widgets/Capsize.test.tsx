// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { CapsizeSteps, FloatPlanBuilder } from './Capsize'
import { CAPSIZE_STEPS, FLOAT_FIELDS } from '../../lib/capsize'

afterEach(cleanup)

const violations = async (el: HTMLElement) => (await axe.run(el, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)

describe('CapsizeSteps (#418)', () => {
  it('starts on counting heads, and steps with Back, Next and the dots', () => {
    render(<CapsizeSteps />)
    expect(screen.getByText(/Step 1 of 5: Count heads/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Back' }).getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText(/Step 2 of 5: Stay with the boat/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Step 5: Signal for help' }))
    expect(screen.getByText(/Step 5 of 5: Signal for help/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next' }).getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByText(/Step 4 of 5: PFDs on/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Step 4: PFDs on' }).getAttribute('aria-current')).toBe('step')
  })

  it('names every step in the caption text', () => {
    render(<CapsizeSteps />)
    for (let i = 0; i < CAPSIZE_STEPS.length; i++) {
      fireEvent.click(screen.getByRole('button', { name: `Step ${i + 1}: ${CAPSIZE_STEPS[i].title}` }))
      expect(screen.getByText(CAPSIZE_STEPS[i].text)).toBeTruthy()
    }
  })

  it('has no axe violations on any step', async () => {
    const { container } = render(<CapsizeSteps />)
    for (let i = 0; i < CAPSIZE_STEPS.length; i++) {
      fireEvent.click(screen.getByRole('button', { name: `Step ${i + 1}: ${CAPSIZE_STEPS[i].title}` }))
      expect(await violations(container)).toEqual([])
    }
  })
})

describe('step buttons at the end of the range', () => {
  it('keep focus when they turn off, and do nothing when pressed', async () => {
    const u = userEvent.setup()
    render(<CapsizeSteps />)
    const next = screen.getByRole('button', { name: 'Next' })
    next.focus()
    for (let k = 0; k < CAPSIZE_STEPS.length - 1; k++) await u.keyboard('{Enter}')
    expect(next.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(next)
    await u.keyboard('{Enter}')
    expect(screen.getByText(new RegExp(`Step ${CAPSIZE_STEPS.length} of ${CAPSIZE_STEPS.length}`))).toBeTruthy()
    const back = screen.getByRole('button', { name: 'Back' })
    back.focus()
    for (let k = 0; k < CAPSIZE_STEPS.length - 1; k++) await u.keyboard('{Enter}')
    expect(back.getAttribute('aria-disabled')).toBe('true')
    expect(document.activeElement).toBe(back)
    await u.keyboard('{Enter}')
    expect(screen.getByText(/Step 1 of/)).toBeTruthy()
  })
})

describe('FloatPlanBuilder (#418)', () => {
  it('writes the plan from the fields, and flags a blank one', () => {
    render(<FloatPlanBuilder />)
    expect(screen.getByText('Every item is filled in.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText(FLOAT_FIELDS[2].label), { target: { value: '6' } })
    expect(screen.getByText('6')).toBeTruthy()
    fireEvent.change(screen.getByLabelText(FLOAT_FIELDS[0].label), { target: { value: '' } })
    expect(screen.getByText('(not filled in)', { selector: 'dd' })).toBeTruthy()
    expect(screen.getByText('Still to fill in: 1 of 8 items.')).toBeTruthy()
  })

  it('clears every field, and the example brings them back', () => {
    render(<FloatPlanBuilder />)
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.getByText('Still to fill in: 8 of 8 items.')).toBeTruthy()
    expect((screen.getByLabelText('Who you’re leaving it with') as HTMLInputElement).value).toBe('')
    fireEvent.click(screen.getByRole('button', { name: 'Example' }))
    expect(screen.getByText('Every item is filled in.')).toBeTruthy()
  })

  it('says who it is left with and reminds you to close it', () => {
    render(<FloatPlanBuilder />)
    fireEvent.change(screen.getByLabelText('Who you’re leaving it with'), { target: { value: 'a friend' } })
    expect(screen.getByText('a friend', { selector: 'strong' })).toBeTruthy()
    expect(screen.getByText(/Close the plan when you get back/)).toBeTruthy()
  })

  it('flags a plan left with the Coast Guard', () => {
    render(<FloatPlanBuilder />)
    expect(screen.queryByText(/not the Coast Guard\./, { selector: '.widget-note' })).toBeNull()
    fireEvent.change(screen.getByLabelText('Who you’re leaving it with'), { target: { value: 'Coast Guard' } })
    expect(screen.getByText(/Every item is filled in\. File it with a friend, family member or marina office, not the Coast Guard\./)).toBeTruthy()
  })

  it('copies the plan as text, and drops "Copied." once the plan changes', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<FloatPlanBuilder />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy as text' }))
    await vi.waitFor(() => expect(screen.getByRole('status').textContent).toBe('Copied.'), { timeout: 5000 })
    expect(writeText.mock.calls[0][0]).toContain('Left with: the marina office')
    fireEvent.change(screen.getByLabelText(FLOAT_FIELDS[2].label), { target: { value: '3' } })
    expect(screen.getByRole('status').textContent).toBe('')
  })

  it('has no axe violations, filled or blank', async () => {
    const { container } = render(<FloatPlanBuilder />)
    expect(await violations(container)).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(await violations(container)).toEqual([])
  })
})
