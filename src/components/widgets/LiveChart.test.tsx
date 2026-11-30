// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'

let noWebGL = false
const easeSpy = vi.fn()
const flySpy = vi.fn()
const created: { opts: Record<string, unknown>; _fadeDuration: number; easeTo: (o: unknown) => void; flyTo: (o: unknown) => void; handlers: Record<string, (e: unknown) => void>; remove: ReturnType<typeof vi.fn> }[] = []
vi.mock('maplibre-gl/dist/maplibre-gl.css', () => ({}))
vi.mock('maplibre-gl/dist/maplibre-gl-worker.mjs?url', () => ({ default: 'worker.mjs' }))
vi.mock('maplibre-gl', () => {
  class Map {
    handlers: Record<string, (e: unknown) => void> = {}
    remove = vi.fn()
    opts: Record<string, unknown>
    constructor(opts: Record<string, unknown>) {
      if (noWebGL) throw new Error('Failed to initialize WebGL')
      this.opts = opts
      this._fadeDuration = (opts.fadeDuration as number) ?? 300
      created.push(this)
    }
    _fadeDuration = 0
    addControl() {}
    easeTo(o: unknown) {
      easeSpy(o)
    }
    flyTo(o: unknown) {
      flySpy(o)
    }
    on(name: string, f: (e: unknown) => void) {
      this.handlers[name] = f
    }
  }
  class NavigationControl {}
  return { Map, NavigationControl, setWorkerUrl: vi.fn() }
})

import { LiveChart } from './LiveChart'
import { setMotionPaused } from '../../lib/motion'

const setOnline = (v: boolean) => Object.defineProperty(navigator, 'onLine', { value: v, configurable: true })

beforeEach(() => {
  created.length = 0
  noWebGL = false
  setOnline(true)
})
afterEach(() => {
  cleanup()
  setMotionPaused(false)
  easeSpy.mockClear()
  flySpy.mockClear()
})

describe('Live chart motion', () => {
  it('keeps the same map when the site Pause switch is toggled, and stops its animations', async () => {
    const user = userEvent.setup()
    render(<LiveChart />)
    await user.click(screen.getByRole('button', { name: 'Open the real chart (online)' }))
    await vi.waitFor(() => expect(created).toHaveLength(1), { timeout: 5000 })
    created[0].easeTo({ zoom: 12 })
    expect(easeSpy).toHaveBeenLastCalledWith({ zoom: 12 })
    expect(created[0]._fadeDuration).toBe(300)
    act(() => setMotionPaused(true))
    expect(created).toHaveLength(1)
    expect(created[0].remove).not.toHaveBeenCalled()
    expect(created[0]._fadeDuration).toBe(0)
    created[0].easeTo({ zoom: 13 })
    created[0].flyTo({ zoom: 14 })
    expect(easeSpy).toHaveBeenLastCalledWith({ zoom: 13, animate: false })
    expect(flySpy).toHaveBeenLastCalledWith({ zoom: 14, animate: false })
    act(() => setMotionPaused(false))
    expect(created).toHaveLength(1)
    expect(created[0]._fadeDuration).toBe(300)
  })
})

describe('Live chart (#435)', () => {
  it('is collapsed, says not for navigation, and does not build a map until opened', () => {
    render(<LiveChart />)
    expect(screen.getByText('Not for navigation')).toBeTruthy()
    const btn = screen.getByRole('button', { name: 'Open the real chart (online)' })
    expect(btn.getAttribute('aria-expanded')).toBe('false')
    expect(created).toHaveLength(0)
  })

  it('opens the map with attribution and find-it prompts, and removes it on close', async () => {
    const user = userEvent.setup()
    render(<LiveChart />)
    await user.click(screen.getByRole('button', { name: 'Open the real chart (online)' }))
    await vi.waitFor(() => expect(created).toHaveLength(1), { timeout: 5000 })
    expect(created[0].opts.attributionControl).toBe(false)
    expect(document.querySelector('.live-chart-attr')?.textContent).toBe('© OpenStreetMap contributors, © OpenSeaMap contributors (ODbL)')
    expect(screen.getByRole('link', { name: 'OpenStreetMap contributors' }).getAttribute('href')).toBe('https://www.openstreetmap.org/copyright')
    expect(screen.getByText(/Find an all-red buoy/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Close the real chart' }))
    expect(created[0].remove).toHaveBeenCalled()
  })

  it('shows an offline message instead of a map', async () => {
    setOnline(false)
    const user = userEvent.setup()
    render(<LiveChart />)
    await user.click(screen.getByRole('button', { name: 'Open the real chart (online)' }))
    expect((await screen.findByRole('status')).textContent).toMatch(/offline/)
    expect(created).toHaveLength(0)
  })

  it('shows a message when the base tiles keep failing', async () => {
    const user = userEvent.setup()
    render(<LiveChart />)
    await user.click(screen.getByRole('button', { name: 'Open the real chart (online)' }))
    await vi.waitFor(() => expect(created).toHaveLength(1), { timeout: 5000 })
    const err = () => created[0].handlers.error({ sourceId: 'osm', error: new Error('x') })
    err()
    err()
    // seamark errors (empty tiles) are not a fault
    created[0].handlers.error({ sourceId: 'seamark' })
    expect(screen.queryByText(/tiles are not loading/)).toBeNull()
    err()
    await waitFor(() => expect(screen.getByText(/tiles are not loading/)).toBeTruthy())
  })

  it('says the device cannot draw the map when WebGL is missing, not that the connection failed', async () => {
    const user = userEvent.setup()
    render(<LiveChart />)
    await user.click(screen.getByRole('button', { name: 'Open the real chart (online)' }))
    await vi.waitFor(() => expect(created).toHaveLength(1), { timeout: 5000 })
    noWebGL = true
    await user.click(screen.getByRole('button', { name: 'Close the real chart' }))
    await user.click(screen.getByRole('button', { name: 'Open the real chart (online)' }))
    const msg = await screen.findByText(/cannot draw the map/)
    expect(msg.textContent).toMatch(/WebGL/)
    expect(screen.queryByText(/Check your connection/)).toBeNull()
  })

  it('has no axe violations open or closed', async () => {
    const user = userEvent.setup()
    const { container } = render(<LiveChart />)
    const rules = { rules: { 'color-contrast': { enabled: false } } }
    expect((await axe.run(container, rules)).violations.map(v => v.id)).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Open the real chart (online)' }))
    await vi.waitFor(() => expect(created).toHaveLength(1), { timeout: 5000 })
    expect((await axe.run(container, rules)).violations.map(v => v.id)).toEqual([])
  })
})
