// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { setMotionPaused } from '../../lib/motion'
import type { PointsOfSail3DProps } from '../../visuals/PointsOfSail3DScene'

// jsdom has no WebGL: pretend it does, and stand in for the three.js scene (#433)
vi.mock('../../three/webgl', () => ({ hasWebGL: () => true }))
const scene = vi.hoisted(() => ({ broken: false }))
vi.mock('../../visuals/PointsOfSail3DScene', () => ({
  default: (p: PointsOfSail3DProps) => {
    if (scene.broken) throw new Error('WebGL context lost')
    return <div role="img" aria-label={p.label} data-testid="pos-3d" data-heading={p.heading} data-wing={String(p.wingOnWing)} data-reduce={String(p.reduce)} data-live={String(p.live)} />
  },
}))

const { PointsOfSailDial, boat3dLabel } = await import('./Sailing')

afterEach(() => {
  cleanup()
  setMotionPaused(false)
  scene.broken = false
  vi.restoreAllMocks()
})

/** The 3D boat shows exactly the dial's state: its heading, and wing on wing only when the dial sets it. */
function expectSameState() {
  const boat = screen.getByTestId('pos-3d')
  expect(boat.dataset.heading).toBe(screen.getByRole('slider', { name: /heading/ }).getAttribute('aria-valuenow'))
  const wing = screen.queryByRole('checkbox', { name: /wing on wing/i }) as HTMLInputElement | null
  expect(boat.dataset.wing).toBe(String(!!wing?.checked))
  expect(boat.getAttribute('aria-label')).toBe(boat3dLabel(Number(boat.dataset.heading), boat.dataset.wing === 'true'))
}

describe('PointsOfSailDial with the 3D boat', () => {
  it('the dial drives the 3D boat, which always shows the dial’s state', async () => {
    const user = userEvent.setup()
    render(<PointsOfSailDial />)
    const boat = await screen.findByTestId('pos-3d', undefined, { timeout: 5000 })
    expect(boat.dataset.heading).toBe('110')
    expectSameState()
    expect(boat.getAttribute('aria-label')).toMatch(/Broad reach, port tack, boom out to starboard with the jib\./)
    screen.getByRole('slider', { name: /heading/ }).focus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByTestId('pos-3d').dataset.heading).toBe('115')
    expectSameState()
    for (const name of ['Starboard close-hauled', 'Port beam reach', 'Starboard broad reach', 'Run', 'In irons']) {
      await user.click(screen.getByRole('button', { name }))
      expectSameState()
    }
    expect(screen.getByTestId('pos-3d').getAttribute('aria-label')).toMatch(/In irons.*sails flapping on the centreline, no drive\./)
    await user.click(screen.getByRole('button', { name: 'Run' }))
    await user.click(screen.getByRole('checkbox', { name: /wing on wing/i }))
    expect(screen.getByTestId('pos-3d').dataset.wing).toBe('true')
    expectSameState()
    expect(screen.getByTestId('pos-3d').getAttribute('aria-label')).toMatch(/boom out to starboard, jib out to port: wing on wing\./)
    // off the run, wing on wing no longer applies, on the dial or on the 3D boat
    screen.getByRole('slider', { name: /heading/ }).focus()
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}')
    expect(screen.getByTestId('pos-3d').dataset.wing).toBe('false')
    expectSameState()
  })

  it('tells the 3D boat when it is off screen, so the flapping sails stop looping there', async () => {
    let fire: (entries: { target: Element; isIntersecting: boolean }[]) => void = () => {}
    const observed = new Set<Element>()
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: typeof fire) {
          fire = cb
        }
        observe(el: Element) {
          observed.add(el)
        }
        unobserve(el: Element) {
          observed.delete(el)
        }
        disconnect() {}
      },
    )
    try {
      const user = userEvent.setup()
      render(<PointsOfSailDial />)
      await screen.findByTestId('pos-3d', undefined, { timeout: 5000 })
      await user.click(screen.getByRole('button', { name: 'In irons' }))
      const panel = [...observed].find(el => el.contains(screen.getByTestId('pos-3d')))!
      expect(panel).toBeTruthy()
      act(() => fire([{ target: panel, isIntersecting: true }]))
      expect(screen.getByTestId('pos-3d').dataset.live).toBe('true')
      act(() => fire([{ target: panel, isIntersecting: false }]))
      expect(screen.getByTestId('pos-3d').dataset.live).toBe('false')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('never states the heel in words', () => {
    for (let h = 0; h < 360; h += 5) for (const w of [false, true]) expect(boat3dLabel(h, w)).not.toMatch(/heel|upright/i)
  })

  it('drops to the dial alone for good, and hides the Boat view switch, if the 3D scene fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    scene.broken = true
    render(<PointsOfSailDial />)
    await vi.waitFor(() => expect(screen.queryByRole('radiogroup', { name: 'Boat view' })).toBeNull(), { timeout: 5000 })
    expect(screen.queryByTestId('pos-3d')).toBeNull()
    expect(screen.queryByText(/Reset view/)).toBeNull()
    expect(screen.getByRole('slider', { name: /heading/ })).toBeTruthy()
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
    expect(boat3dLabel(314, false)).toMatch(/Close-hauled, starboard tack, boom out to port with the jib\./)
  })

  it('has no axe violations with the 3D boat showing', async () => {
    const { container } = render(<PointsOfSailDial />)
    await screen.findByTestId('pos-3d', undefined, { timeout: 5000 })
    const r = await axe.run(container.querySelector('.dial')!, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
})
