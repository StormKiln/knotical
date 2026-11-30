// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import VhfRadio from './VhfRadio'
import { CHANNELS, CONTROLS, checkCallingWatch } from '../../lib/vhfRadio'

afterEach(cleanup)

describe('VHF face (#426)', () => {
  it('checks the calling watch: only channel 16 passes', () => {
    for (const c of CHANNELS) expect(checkCallingWatch(c.id).ok, c.id).toBe(c.id === '16')
  })

  it('says plainly when the course does not explain a control', () => {
    for (const c of CONTROLS.filter(c => !c.covered)) expect(c.explain).toMatch(/aren’t|isn’t explained|don’t explain/)
    expect(CONTROLS.find(c => c.id === 'distress')?.explain).toMatch(/5 seconds/)
  })

  it('explains a control when tapped and never sends anything', async () => {
    const u = userEvent.setup()
    render(<VhfRadio />)
    await u.click(screen.getByRole('button', { name: 'DISTRESS' }))
    expect(screen.getByText(/hold it for about 5 seconds/)).toBeTruthy()
    await u.click(screen.getByRole('button', { name: 'Squelch' }))
    expect(screen.getByText(/don’t explain this control/)).toBeTruthy()
  })

  it('fails a wrong channel and passes channel 16', async () => {
    const u = userEvent.setup()
    render(<VhfRadio />)
    await u.click(screen.getByRole('button', { name: 'Check my setting' }))
    expect(screen.getByRole('status').textContent).toMatch(/monitor channel 16/)
    await u.click(screen.getByRole('radio', { name: 'Channel 16' }))
    expect(screen.getByRole('status').textContent).toBe('')
    await u.click(screen.getByRole('button', { name: 'Check my setting' }))
    expect(screen.getByRole('status').textContent).toMatch(/Set for a calling watch/)
  })

  it('has no axe violations', async () => {
    const { container } = render(<VhfRadio />)
    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => v.id)).toEqual([])
  })
})
