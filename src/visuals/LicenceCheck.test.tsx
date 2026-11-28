// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LicenceCheck } from './LicenceCheck'

afterEach(cleanup)

const result = () => document.querySelector('.lic-result') as HTMLElement

describe('licence helper (#201)', () => {
  it('opens on the club sailboat: licence required', () => {
    render(<LicenceCheck />)
    expect(screen.getByRole('button', { name: /Club 8 m sailboat/ }).getAttribute('aria-pressed')).toBe('true')
    expect(result().textContent).toContain('Licence required')
    expect(result().getAttribute('aria-live')).toBe('polite')
  })

  it('walks the presets, showing the course answer only where it differs', async () => {
    render(<LicenceCheck />)
    await userEvent.click(screen.getByRole('button', { name: /6 hp outboard/ }))
    await waitFor(() => expect(result().textContent).toContain('No licence required'))
    await userEvent.click(screen.getByRole('button', { name: /10 hp outboard/ }))
    await waitFor(() => expect(result().textContent).toMatch(/Licence required.*its own licence/))
    await userEvent.click(screen.getByRole('button', { name: /from 31 Dec 2027/ }))
    await waitFor(() => expect(result().textContent).toContain('Course answer'))
    await userEvent.click(screen.getByRole('button', { name: /registered cruiser/ }))
    await waitFor(() => expect(result().textContent).toMatch(/Registered instead.*Course answer.*identified by its name/))
  })

  it('the steppers are labelled buttons, and 9 to 10 hp flips the answer', async () => {
    render(<LicenceCheck />)
    await userEvent.click(screen.getByRole('button', { name: /6 hp outboard/ }))
    const more = screen.getByRole('button', { name: 'More engine power, all engines' })
    for (let i = 0; i < 3; i++) await userEvent.click(more)
    expect((screen.getByLabelText('Engine power, all engines') as HTMLInputElement).value).toBe('9')
    await waitFor(() => expect(result().textContent).toContain('No licence required'))
    await userEvent.click(more)
    await waitFor(() => expect(result().textContent).toContain('Licence required'))
    // switching to kilowatts converts, and keeps the answer
    await userEvent.click(screen.getByRole('radio', { name: 'kW' }))
    expect((screen.getByLabelText('Engine power, all engines') as HTMLInputElement).value).toBe('7.5')
    expect(result().textContent).toMatch(/^.*Licence required/)
  })

  it('the register box gives “registered instead”', async () => {
    render(<LicenceCheck />)
    await userEvent.click(screen.getByRole('checkbox', { name: /Canadian Register of Vessels/ }))
    await waitFor(() => expect(result().textContent).toContain('Registered instead'))
  })
})
