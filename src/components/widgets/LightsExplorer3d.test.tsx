// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { setMotionPaused } from '../../lib/motion'
import type { Lights3DProps } from '../../visuals/Lights3DScene'
import { litKeys } from '../../visuals/lights3d'
import { lampKeys } from '../../visuals/nightScene'

// jsdom has no WebGL: pretend it does, and stand in for the three.js scene with the lamps it would light (#432)
vi.mock('../../three/webgl', () => ({ hasWebGL: () => true }))
vi.mock('../../visuals/Lights3DScene', () => ({
  default: (p: Lights3DProps) => <div role="img" aria-label={p.label} data-testid="lights-3d" data-vessel={p.vessel} data-aspect={p.aspect} data-lit={litKeys(p.vessel, p.aspect).join('|')} />,
}))

const { LightsExplorer } = await import('./Rules')

afterEach(() => {
  cleanup()
  setMotionPaused(false)
})

const scene = () => screen.getByTestId('lights-3d')
const readout = () => document.querySelector('.night-readout')!.textContent

describe('LightsExplorer in 3D', () => {
  it('shows the 3D night scene where WebGL works, with a readout of the lights in view', async () => {
    render(<LightsExplorer />)
    await screen.findByTestId('lights-3d', undefined, { timeout: 5000 })
    expect(screen.getByRole('radio', { name: '3D' }).getAttribute('aria-checked')).toBe('true')
    expect(scene().dataset.vessel).toBe('power')
    expect(scene().dataset.aspect).toBe('30')
    expect(readout()).toBe('From the starboard bow (30°) you see: green sidelight and white masthead light.')
  })

  it('moves the observer with the slider, the step buttons (by keyboard) and the bearing chips, and the lit lamps follow the 2D logic', async () => {
    const user = userEvent.setup()
    render(<LightsExplorer />)
    await screen.findByTestId('lights-3d', undefined, { timeout: 5000 })
    fireEvent.change(screen.getByRole('slider'), { target: { value: '225' } })
    expect(scene().dataset.aspect).toBe('225')
    expect(scene().dataset.lit).toBe(lampKeys('power', 225))
    expect(readout()).toBe('From the port quarter (225°) you see: white sternlight.')

    screen.getByRole('button', { name: 'Move 15° clockwise round the vessel' }).focus()
    await user.keyboard('{Enter}')
    expect(scene().dataset.aspect).toBe('240')
    await user.click(screen.getByRole('button', { name: 'Move 15° anticlockwise round the vessel' }))
    await user.click(screen.getByRole('button', { name: 'Move 15° anticlockwise round the vessel' }))
    expect(scene().dataset.aspect).toBe('210')

    await user.click(screen.getByRole('button', { name: 'Ahead' }))
    expect(scene().dataset.aspect).toBe('0')
    await user.click(screen.getByRole('button', { name: 'Move 15° anticlockwise round the vessel' }))
    expect(scene().dataset.aspect).toBe('345')
    expect(readout()).toBe('From ahead (345°) you see: red sidelight and white masthead light.')
  })

  it('walks round the vessel when the picture is dragged sideways', async () => {
    render(<LightsExplorer />)
    await screen.findByTestId('lights-3d', undefined, { timeout: 5000 })
    const pad = document.querySelector('.night-orbit') as HTMLDivElement
    Object.defineProperty(pad, 'clientWidth', { value: 300 })
    fireEvent.pointerDown(pad, { pointerId: 1, button: 0, clientX: 100 })
    fireEvent.pointerMove(pad, { pointerId: 1, clientX: 250 })
    expect(scene().dataset.aspect).toBe('120')
    fireEvent.pointerUp(pad, { pointerId: 1, clientX: 250 })
    fireEvent.pointerMove(pad, { pointerId: 1, clientX: 0 })
    expect(scene().dataset.aspect).toBe('120')
  })

  it('follows the vessel and the engine switch', async () => {
    const user = userEvent.setup()
    render(<LightsExplorer />)
    await screen.findByTestId('lights-3d', undefined, { timeout: 5000 })
    await user.click(screen.getByRole('radio', { name: 'Sail, tricolour' }))
    expect(scene().dataset.vessel).toBe('tricolour')
    expect(readout()).toBe('From the starboard bow (30°) you see: green light at the masthead.')
    await user.click(screen.getByRole('switch'))
    expect(scene().dataset.vessel).toBe('power')
  })

  it('switches to the flat picture and back', async () => {
    const user = userEvent.setup()
    render(<LightsExplorer />)
    await screen.findByTestId('lights-3d', undefined, { timeout: 5000 })
    await user.click(screen.getByRole('radio', { name: 'Flat' }))
    expect(screen.queryByTestId('lights-3d')).toBeNull()
    expect(document.querySelector('svg.night-view')).toBeTruthy()
    expect(readout()).toMatch(/you see: green sidelight and white masthead light/)
    await user.click(screen.getByRole('radio', { name: '3D' }))
    expect(await screen.findByTestId('lights-3d')).toBeTruthy()
  })

  it('starts on the flat picture under the Pause switch, and offers 3D', () => {
    setMotionPaused(true)
    render(<LightsExplorer />)
    expect(screen.queryByTestId('lights-3d')).toBeNull()
    expect(screen.getByRole('radio', { name: 'Flat' }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('radio', { name: '3D' })).toBeTruthy()
  })

  it('has no axe violations in the 3D view', async () => {
    const { container } = render(<LightsExplorer />)
    await screen.findByTestId('lights-3d', undefined, { timeout: 5000 })
    const r = await axe.run(container.querySelector('.widget.lights')!, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
})
