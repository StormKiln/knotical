// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import VhfRadio from './VhfRadio'
import { CHANNELS, DISTRESS, checkCallingWatch } from '../../lib/vhfRadio'

afterEach(cleanup)

describe('VHF face (#426)', () => {
  it('checks the calling watch: only channel 16 passes', () => {
    for (const c of CHANNELS) expect(checkCallingWatch(c.id).ok, c.id).toBe(c.id === '16')
  })

  it('shows only the controls the course explains', () => {
    render(<VhfRadio />)
    expect(DISTRESS.explain).toMatch(/5 seconds.*channel 70.*channel 16/)
    for (const name of [/squelch/i, /dual/i, /power/i]) expect(screen.queryByRole('button', { name })).toBeNull()
  })

  it('explains DISTRESS when tapped, and a channel when picked', async () => {
    const u = userEvent.setup()
    render(<VhfRadio />)
    const distress = screen.getByRole('button', { name: 'DISTRESS' })
    await u.click(distress)
    expect(distress.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText(/hold it for about 5 seconds/)).toBeTruthy()
    await u.click(screen.getByRole('radio', { name: 'Channel 70 (DSC)' }))
    expect(distress.getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByText(/never used for voice/)).toBeTruthy()
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Radio display: Channel 70 (DSC)')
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
