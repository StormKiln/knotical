// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { LightsExplorer } from './Rules'

afterEach(cleanup)

describe('LightsExplorer without WebGL (#432)', () => {
  it('shows the 2D night view, offers no 3D, and still names the lights in view', () => {
    const { container } = render(<LightsExplorer />)
    expect(container.querySelector('svg.night-view')).toBeTruthy()
    expect(container.querySelector('.night-orbit')).toBeNull()
    expect(screen.queryByRole('radio', { name: '3D' })).toBeNull()
    expect(container.querySelector('.night-readout')!.textContent).toBe('From the starboard bow (30°) you see: green sidelight and white masthead light.')
  })

  it('has no axe violations', async () => {
    const { container } = render(<LightsExplorer />)
    const r = await axe.run(container.querySelector('.widget.lights')!, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
})
