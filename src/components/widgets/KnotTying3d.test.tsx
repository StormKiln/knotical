// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { setMotionPaused } from '../../lib/motion'
import type { Knot3DProps } from '../../visuals/Knot3DScene'

// jsdom has no WebGL: pretend it does, and stand in for the three.js scene (#431)
vi.mock('../../three/webgl', () => ({ hasWebGL: () => true }))
vi.mock('../../visuals/Knot3DScene', () => ({
  default: (p: Knot3DProps) => <div role="img" aria-label={p.label} data-testid="knot-3d" data-mirror={String(p.mirror)} data-yaw={p.yaw.toFixed(3)} data-cuts={p.cuts.join(',')} />,
}))

const { default: KnotPractice } = await import('./KnotTying')

afterEach(() => {
  cleanup()
  setMotionPaused(false)
})

describe('KnotPractice in 3D', () => {
  it('shows the 3D view where WebGL works, in step with the steps', async () => {
    const user = userEvent.setup()
    render(<KnotPractice />)
    await user.click(screen.getByRole('button', { name: 'Bowline' }))
    const scene = await screen.findByTestId('knot-3d', undefined, { timeout: 5000 })
    expect(scene.getAttribute('aria-label')).toMatch(/Bowline, step 1 of 4/)
    expect(screen.getByRole('radio', { name: '3D' }).getAttribute('aria-checked')).toBe('true')
    await user.click(screen.getByRole('button', { name: /Next/ }))
    await vi.waitFor(() => expect(screen.getByTestId('knot-3d').getAttribute('aria-label')).toMatch(/step 2 of 4/), { timeout: 5000 })
  })

  it('turns by keyboard, mirrors, and switches back to the drawing', async () => {
    const user = userEvent.setup()
    render(<KnotPractice />)
    await screen.findByTestId('knot-3d', undefined, { timeout: 5000 })
    screen.getByRole('button', { name: 'Turn right' }).focus()
    await user.keyboard('{Enter}')
    expect(Number(screen.getByTestId('knot-3d').dataset.yaw)).toBeCloseTo(Math.PI / 4)
    await user.click(screen.getByRole('button', { name: 'See the back' }))
    expect(Number(screen.getByTestId('knot-3d').dataset.yaw)).toBeCloseTo(Math.PI * 1.25)
    await user.click(screen.getByRole('button', { name: 'Reset view' }))
    expect(Number(screen.getByTestId('knot-3d').dataset.yaw)).toBe(0)

    const mirror = screen.getByRole('button', { name: 'Mirror image' })
    await user.click(mirror)
    expect(mirror.getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByTestId('knot-3d').dataset.mirror).toBe('true')
    expect(screen.getByText(/where a step says left, read right/)).toBeTruthy()

    await user.click(screen.getByRole('radio', { name: 'Drawing' }))
    expect(screen.queryByTestId('knot-3d')).toBeNull()
    expect(screen.getByRole('img', { name: /Figure eight \(mirror image\), step 1/ }).tagName.toLowerCase()).toBe('svg')
    expect(screen.queryByRole('button', { name: 'Turn right' })).toBeNull()
  })

  it('starts on the drawing under reduced motion or the Pause switch, and offers 3D', async () => {
    setMotionPaused(true)
    render(<KnotPractice />)
    expect(screen.queryByTestId('knot-3d')).toBeNull()
    expect(screen.getByRole('radio', { name: 'Drawing' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('radio', { name: '3D' })).toBeTruthy()
  })

  it('has no axe violations in the 3D view', async () => {
    const { container } = render(<KnotPractice />)
    await screen.findByTestId('knot-3d', undefined, { timeout: 5000 })
    const r = await axe.run(container.querySelector('.knot-tying')!, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
})
