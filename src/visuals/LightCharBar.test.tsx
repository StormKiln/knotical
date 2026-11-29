// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LightCharBar } from './LightCharBar'
import { Visual } from './Visual'
import { LightCharExplorer } from '../components/widgets/Navigation'

afterEach(cleanup)

describe('LightCharBar (#234)', () => {
  it('labels the bar with the rhythm spelled out', () => {
    render(<LightCharBar char="Oc(2) R 8s" />)
    expect(screen.getByRole('img', { name: 'Group occulting, group of 2, red, every 8 seconds' })).toBeTruthy()
    expect(screen.getByText('period 8 s')).toBeTruthy()
  })

  it('does not name the class in a quiz picture', () => {
    render(<Visual spec={{ type: 'lightchar', char: 'Iso W 4s' }} />)
    const label = screen.getByRole('img').getAttribute('aria-label') ?? ''
    expect(label).toMatch(/light 2 s, dark 2 s/i)
    expect(label).not.toMatch(/isophase/i)
  })

  it('cuts one light spell per flash out of the dark band for each period shown', () => {
    const { container } = render(<LightCharBar char="Fl(3) R 10s" lamp={false} />)
    // 2.5 periods: 3 + 3 + the first 3 flashes of the third period, plus the band itself
    expect(container.querySelectorAll('rect').length).toBe(1 + 9)
  })
})

describe('LightCharExplorer (#234)', () => {
  it('switches character and states the light-versus-dark rule', async () => {
    const user = userEvent.setup()
    render(<LightCharExplorer />)
    await user.click(screen.getByRole('button', { name: 'Iso' }))
    expect(screen.getByRole('button', { name: 'Iso' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(/Light and dark exactly equal/)).toBeTruthy()
    expect(screen.getByText(/E Int W 4s/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Fl(3)' }))
    expect(screen.getByText(/Less light than dark/)).toBeTruthy()
    expect(screen.getByText(/GpFl\(3\) R 10s/)).toBeTruthy()
  })
})
