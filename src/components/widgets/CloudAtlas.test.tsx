// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CloudExplorer, CumulusLifeCycle } from './CloudAtlas'
import { CLOUDS } from '../../content/clouds'

vi.mock('framer-motion', async orig => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => true }))
afterEach(cleanup)

describe('cloud explorer (#212)', () => {
  it('names every cloud as a button, and a keyboard pick shows its card', async () => {
    const user = userEvent.setup()
    render(<CloudExplorer />)
    for (const c of CLOUDS) expect(screen.getByRole('button', { name: c.name })).toBeTruthy()
    screen.getByRole('button', { name: 'Cirrostratus' }).focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Cirrostratus' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(/halo round the sun or moon\./)).toBeTruthy()
    expect(screen.getByText('Change on the way')).toBeTruthy()
  })
  it('notes the nimbostratus height difference only on its card', async () => {
    const user = userEvent.setup()
    render(<CloudExplorer />)
    expect(screen.queryByText(/World Meteorological Organization/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Nimbostratus' }))
    expect(screen.getByText(/World Meteorological Organization/)).toBeTruthy()
  })
  it('a tap on a cloud in the sky picks it too', async () => {
    const user = userEvent.setup()
    const { container } = render(<CloudExplorer />)
    await user.click(container.querySelector('[data-cloud="cumulonimbus"]')!)
    expect(screen.getByRole('button', { name: 'Cumulonimbus' }).getAttribute('aria-pressed')).toBe('true')
  })
})

describe('cumulus life cycle (#212)', () => {
  it('steps through the thunderstorm day by keyboard: cumulus, congestus, cumulonimbus', async () => {
    const user = userEvent.setup()
    render(<CumulusLifeCycle />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/cumulus over the water/)
    await user.click(screen.getByRole('button', { name: 'Early afternoon' }))
    expect(screen.getByText(/Early afternoon: Cumulus congestus/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Mid-afternoon' }))
    expect(screen.getByText(/Mid-afternoon: Cumulonimbus/)).toBeTruthy()
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/anvil top.*sails down/)
  })
  it('on a fair day the cumulus fade by late afternoon', async () => {
    const user = userEvent.setup()
    render(<CumulusLifeCycle />)
    await user.click(screen.getByRole('radio', { name: 'Fair day' }))
    await user.click(screen.getByRole('button', { name: 'Late afternoon' }))
    expect(screen.getByText(/Late afternoon: Fading cumulus/)).toBeTruthy()
  })
  it('plays the day on its own, and can be paused', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<CumulusLifeCycle />)
    await user.click(screen.getByRole('button', { name: 'Play the day' }))
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
    for (let i = 0; i < 3; i++) await act(() => vi.advanceTimersByTimeAsync(2300))
    expect(screen.getByText(/Mid-afternoon: Cumulonimbus/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Play the day again' })).toBeTruthy()
    vi.useRealTimers()
  })
})
