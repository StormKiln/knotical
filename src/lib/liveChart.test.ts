import { describe, expect, it, vi } from 'vitest'
import type { Map as MapLibreMap } from 'maplibre-gl'
import config from '../../vite.config'
import { ATTRIBUTION_PARTS, CENTRE, OSM_TILES, SEAMARK_TILES, TILE_HOSTS, createTileHealth, liveChartStyle, stillWhilePaused } from './liveChart'

describe('live chart style (#435)', () => {
  it('layers the OpenSeaMap seamarks over the OpenStreetMap base', () => {
    const s = liveChartStyle()
    expect(s.layers.map(l => l.id)).toEqual(['osm', 'seamark'])
    expect(s.sources.osm).toMatchObject({ type: 'raster', tiles: [OSM_TILES] })
    expect(s.sources.seamark).toMatchObject({ type: 'raster', tiles: [SEAMARK_TILES] })
    expect(OSM_TILES).toBe('https://tile.openstreetmap.org/{z}/{x}/{y}.png')
    expect(SEAMARK_TILES).toBe('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png')
  })
  it('is centred near Ottawa and credits both projects', () => {
    expect(CENTRE[0]).toBeGreaterThan(-76)
    expect(CENTRE[0]).toBeLessThan(-75.5)
    expect(CENTRE[1]).toBeGreaterThan(45.2)
    expect(CENTRE[1]).toBeLessThan(45.6)
    expect(ATTRIBUTION_PARTS.map(p => p.before + p.text + (p.after ?? '')).join('')).toBe('© OpenStreetMap contributors, © OpenSeaMap contributors (ODbL)')
  })
})

describe('tile health', () => {
  it('reports failure only after repeated errors with nothing loaded', () => {
    const h = createTileHealth(3)
    expect([h.baseFailed(), h.baseFailed(), h.baseFailed()]).toEqual([false, false, true])
  })
  it('never reports failure once a tile has loaded', () => {
    const h = createTileHealth(2)
    h.tileLoaded()
    expect([h.baseFailed(), h.baseFailed(), h.baseFailed()]).toEqual([false, false, false])
  })
})

describe('service worker', () => {
  it('has no runtime caching that could match the tile hosts', () => {
    const plugins = (config.plugins ?? []).flat() as { name?: string }[]
    expect(plugins.length).toBeGreaterThan(0)
    const src = JSON.stringify((config as unknown as { plugins: unknown }).plugins, (_k, v) => (v instanceof RegExp ? v.source : v))
    for (const host of TILE_HOSTS) expect(src).not.toContain(host)
  })
})

describe('stillWhilePaused', () => {
  const asMap = (o: object) => o as unknown as MapLibreMap

  it('wraps the internal camera (MapLibre 6), keeps the caller options, and adds animate: false only while paused', () => {
    const easeTo = vi.fn()
    const flyTo = vi.fn()
    const camera = { easeTo, flyTo }
    let paused = false
    stillWhilePaused(asMap({ _camera: camera }), () => paused)
    camera.easeTo({ zoom: 12, duration: 900 }, { originalEvent: 1 })
    expect(easeTo).toHaveBeenLastCalledWith({ zoom: 12, duration: 900 }, { originalEvent: 1 })
    paused = true
    camera.easeTo({ zoom: 13, duration: 900 }, { originalEvent: 2 })
    camera.flyTo({ zoom: 14, essential: true })
    expect(easeTo).toHaveBeenLastCalledWith({ zoom: 13, duration: 900, animate: false }, { originalEvent: 2 })
    expect(flyTo).toHaveBeenLastCalledWith({ zoom: 14, essential: true, animate: false }, undefined)
    expect(easeTo.mock.contexts.at(-1)).toBe(camera)
  })

  it('falls back to the map itself, and never throws when the internals are missing or frozen', () => {
    const easeTo = vi.fn()
    const map = { easeTo }
    stillWhilePaused(asMap(map), () => true)
    map.easeTo({ zoom: 3 })
    expect(easeTo).toHaveBeenLastCalledWith({ zoom: 3, animate: false }, undefined)
    expect(() => stillWhilePaused(asMap({}), () => true)).not.toThrow()
    expect(() => stillWhilePaused(asMap(Object.freeze({ easeTo: vi.fn(), flyTo: vi.fn() })), () => true)).not.toThrow()
    expect(() => stillWhilePaused(asMap({ _camera: 'gone', easeTo: 5 }), () => true)).not.toThrow()
  })
})
