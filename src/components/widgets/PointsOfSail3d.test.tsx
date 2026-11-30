// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { setMotionPaused } from '../../lib/motion'
import type { PointsOfSail3DProps } from '../../visuals/PointsOfSail3DScene'

// jsdom has no WebGL: pretend it does, and stand in for the three.js scene (#433)
vi.mock('../../three/webgl', () => ({ hasWebGL: () => true }))
vi.mock('../../visuals/PointsOfSail3DScene', () => ({
  default: (p: PointsOfSail3DProps) => <div role="img" aria-label={p.label} data-testid="pos-3d" data-heading={p.heading} data-wing={String(p.wingOnWing)} data-reduce={String(p.reduce)} />,
}))

const { PointsOfSailDial, boat3dLabel } = await import('./Sailing')

afterEach(() => {
  cleanup()
  setMotionPaused(false)
})

describe('PointsOfSailDial with the 3D boat', () => {
  it('the dial drives the 3D boat', async () => {
    const user = userEvent.setup()
    render(<PointsOfSailDial />)
    const boat = await screen.findByTestId('pos-3d', undefined, { timeout: 5000 })
    expect(boat.dataset.heading).toBe('110')
    expect(boat.getAttribute('aria-label')).toMatch(/Broad reach, port tack, boom out to starboard with the jib, the boat heeling to starboard/)
    screen.getByRole('slider', { name: /heading/ }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByTestId('pos-3d').dataset.heading).toBe('115')
    await user.click(screen.getByRole('button', { name: 'In irons' }))
    expect(screen.getByTestId('pos-3d').getAttribute('aria-label')).toMatch(/In irons.*sails flapping on the centreline, the boat upright/)
    await user.click(screen.getByRole('button', { name: 'Run' }))
    await user.click(screen.getByRole('checkbox', { name: /wing on wing/i }))
    expect(screen.getByTestId('pos-3d').dataset.wing).toBe('true')
    expect(screen.getByTestId('pos-3d').getAttribute('aria-label')).toMatch(/jib out to port: wing on wing, the boat nearly upright/)
  })

  it('switches back to the dial alone', async () => {
    const user = userEvent.setup()
    render(<PointsOfSailDial />)
    await screen.findByTestId('pos-3d', undefined, { timeout: 5000 })
    await user.click(screen.getByRole('radio', { name: 'Dial' }))
    expect(screen.queryByTestId('pos-3d')).toBeNull()
    expect(screen.getByRole('slider', { name: /heading/ })).toBeTruthy()
  })

  it('starts on the dial alone under the Pause switch, and offers the 3D boat', async () => {
    setMotionPaused(true)
    const user = userEvent.setup()
    render(<PointsOfSailDial />)
    expect(screen.queryByTestId('pos-3d')).toBeNull()
    expect(screen.getByRole('radio', { name: 'Dial' }).getAttribute('aria-checked')).toBe('true')
    await user.click(screen.getByRole('radio', { name: 'Dial and 3D boat' }))
    const boat = await screen.findByTestId('pos-3d', undefined, { timeout: 5000 })
    expect(boat.dataset.reduce).toBe('true')
  })

  it('names the tack and the leeward side', () => {
    expect(boat3dLabel(314, false)).toMatch(/Close-hauled, starboard tack, boom out to port with the jib, the boat heeling to port/)
  })

  it('has no axe violations with the 3D boat showing', async () => {
    const { container } = render(<PointsOfSailDial />)
    await screen.findByTestId('pos-3d', undefined, { timeout: 5000 })
    const r = await axe.run(container.querySelector('.dial')!, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
})
