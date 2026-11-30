// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'

const created: { opts: Record<string, unknown>; handlers: Record<string, (e: unknown) => void>; remove: ReturnType<typeof vi.fn> }[] = []
vi.mock('maplibre-gl/dist/maplibre-gl.css', () => ({}))
vi.mock('maplibre-gl/dist/maplibre-gl-worker.mjs?url', () => ({ default: 'worker.mjs' }))
vi.mock('maplibre-gl', () => {
  class Map {
    handlers: Record<string, (e: unknown) => void> = {}
    remove = vi.fn()
    opts: Record<string, unknown>
    constructor(opts: Record<string, unknown>) {
      this.opts = opts
      created.push(this)
    }
    addControl() {}
    on(name: string, f: (e: unknown) => void) {
      this.handlers[name] = f
    }
  }
  class NavigationControl {}
  return { Map, NavigationControl, setWorkerUrl: vi.fn() }
})

import { LiveChart } from './LiveChart'

const setOnline = (v: boolean) => Object.defineProperty(navigator, 'onLine', { value: v, configurable: true })

beforeEach(() => {
  created.length = 0
  setOnline(true)
})
afterEach(cleanup)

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
    expect(screen.getByText('© OpenStreetMap contributors, © OpenSeaMap contributors (ODbL)')).toBeTruthy()
    expect(screen.getByText(/Find a red mark/)).toBeTruthy()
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
