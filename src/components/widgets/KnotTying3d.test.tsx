// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { setMotionPaused } from '../../lib/motion'
import type { Knot3DProps } from '../../visuals/Knot3DScene'

// jsdom has no WebGL: pretend it does, and stand in for the three.js scene (#431)
vi.mock('../../three/webgl', () => ({ hasWebGL: () => true }))
const scene = vi.hoisted(() => ({ broken: false }))
vi.mock('../../visuals/Knot3DScene', () => ({
  default: (p: Knot3DProps) => {
    if (scene.broken) throw new Error('Error creating WebGL context')
    return <div role="img" aria-label={p.label} data-testid="knot-3d" data-mirror={String(p.mirror)} data-yaw={p.yaw.toFixed(3)} data-cuts={p.cuts.join(',')} />
  },
}))

const { default: KnotPractice } = await import('./KnotTying')

afterEach(() => {
  cleanup()
  setMotionPaused(false)
  scene.broken = false
  vi.restoreAllMocks()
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

  it('drops the 3D controls for good if the scene fails, and shows the drawing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    scene.broken = true
    render(<KnotPractice />)
    await vi.waitFor(() => expect(screen.queryByRole('radio', { name: '3D' })).toBeNull(), { timeout: 5000 })
    expect(screen.queryByRole('button', { name: 'Turn right' })).toBeNull()
    expect(screen.getByRole('img', { name: /Figure eight, step 1/ }).tagName.toLowerCase()).toBe('svg')
    expect(screen.getByText(/the dashed arrow shows where it goes next/)).toBeTruthy()
  })

  it('never shows a growth cut short once the step has changed, even back to the same shape', async () => {
    // drive the growth's animation frames by hand, so it is caught part way every time
    const frames = new Map<number, FrameRequestCallback>()
    let id = 0
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(cb => (frames.set(++id, cb), id))
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(i => void frames.delete(i))
    vi.spyOn(performance, 'now').mockReturnValue(0)
    const flush = (t: number) =>
      act(() => {
        const due = [...frames.values()]
        frames.clear()
        due.forEach(f => f(t))
      })
    const user = userEvent.setup()
    render(<KnotPractice />)
    await user.click(screen.getByRole('button', { name: 'Reef knot' }))
    await screen.findByTestId('knot-3d', undefined, { timeout: 5000 })
    const next = () => screen.getByRole('button', { name: /^Next/ })
    const cuts = () => screen.getByTestId('knot-3d').dataset.cuts!
    for (let i = 0; i < 2; i++) {
      await user.click(next())
      flush(5000)
    }
    expect(cuts()).toBe('8,8')
    // step 4 grows both ends from 8 to the end (11); stop it part way, then step on and back
    await user.click(next())
    flush(300)
    expect(cuts()).not.toBe('11,11')
    expect(cuts()).not.toBe('8,8')
    await user.click(next())
    await user.click(screen.getByRole('button', { name: /Prev/ }))
    flush(5000)
    expect(cuts()).toBe('11,11')
  })

  it('has no axe violations in the 3D view', async () => {
    const { container } = render(<KnotPractice />)
    await screen.findByTestId('knot-3d', undefined, { timeout: 5000 })
    const r = await axe.run(container.querySelector('.knot-tying')!, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
})
