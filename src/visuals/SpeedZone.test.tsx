// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SpeedZone, SpeedZoneQuizView } from './SpeedZone'
import { Visual } from './Visual'

vi.mock('framer-motion', async orig => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => true }))
afterEach(cleanup)

describe('SpeedZone (#197)', () => {
  it('toggles the water by keyboard, greys the band for an exception, and says why', async () => {
    const user = userEvent.setup()
    render(<SpeedZone />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/30 metre band .* 10 kilometre/)
    screen.getByRole('button', { name: 'Canal' }).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Canal' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/greyed out/)
    expect(screen.getByText(/Canals are exempt/)).toBeTruthy()
  })
  it('with reduced motion, a run jumps to the result with the wake still showing', async () => {
    const user = userEvent.setup()
    const { container } = render(<SpeedZone />)
    await user.click(screen.getByRole('button', { name: /Keep up 25/ }))
    await user.click(screen.getByRole('button', { name: /Run the boat in/ }))
    expect(screen.getByText(/Too fast/)).toBeTruthy()
    expect(screen.getByText(/wake reached/)).toBeTruthy()
    expect(container.querySelectorAll('circle[fill="none"][stroke="#fff"]').length).toBeGreaterThan(3)
  })
  it('draws the quiz picture from its spec', () => {
    render(<Visual spec={{ type: 'speedzone', dist: 20, kmh: 15 }} />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/20 metres off the shore, at 15 kilometres/)
    render(<SpeedZoneQuizView dist={45} kmh={25} />)
    expect(screen.getAllByText('45 m')).toHaveLength(1)
  })
})
