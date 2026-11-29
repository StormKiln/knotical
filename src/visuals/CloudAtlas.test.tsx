// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { CloudPicture, DRAW_ORDER, SKY_LAYOUT, SkyScene, heap } from './CloudAtlas'
import { Visual } from './Visual'
import { CLOUD_TERMS, CLOUDS } from '../content/clouds'
import { SKY_BOUNDS, fits } from './labelPins'

afterEach(cleanup)

describe('cloud atlas drawing (#212)', () => {
  it('draws, places and pins every cloud in the data, and nothing else', () => {
    const ids = CLOUDS.map(c => c.id).sort()
    expect([...DRAW_ORDER].sort()).toEqual(ids)
    expect(Object.keys(SKY_LAYOUT).sort()).toEqual(ids)
    const { container } = render(<SkyScene />)
    expect([...container.querySelectorAll('[data-cloud]')].map(g => g.getAttribute('data-cloud')).sort()).toEqual(ids)
    for (const c of CLOUDS) expect(container.querySelector(`[data-cloud="${c.id}"] path, [data-cloud="${c.id}"] ellipse, [data-cloud="${c.id}"] circle`), c.id).toBeTruthy()
  })
  it('puts each cloud in its band on the deck’s chart', () => {
    const band = (y: number) => (y < 210 ? 'high' : y < 390 ? 'middle' : 'low')
    for (const c of CLOUDS) {
      const [, y, , h] = SKY_LAYOUT[c.id].box
      if (c.band === 'vertical') expect(y + h, c.id).toBeGreaterThan(390)
      else expect(band(y + h / 2), c.id).toBe(c.band)
    }
  })
  it('every pin fits inside the sky either way up', () => {
    for (const c of CLOUDS) expect(fits(SKY_LAYOUT[c.id].pin, -1, SKY_BOUNDS) || fits(SKY_LAYOUT[c.id].pin, 1, SKY_BOUNDS), c.id).toBe(true)
  })
  it('the sky’s accessible name lists every cloud by band', () => {
    render(<SkyScene />)
    const label = screen.getByRole('img').getAttribute('aria-label')!
    for (const c of CLOUDS) expect(label.toLowerCase()).toContain(c.name.toLowerCase())
    expect(label).toMatch(/2000 metres \(6500 feet\).*7000 metres \(23 000 feet\)/)
  })
  it('heap outlines are the same on every render', () => {
    expect(heap(100, 200, 80, 40, 5).d).toBe(heap(100, 200, 80, 40, 5).d)
    expect(heap(100, 200, 80, 40, 5).d).not.toBe(heap(100, 200, 80, 40, 6).d)
  })
  it('the quiz picture shows one cloud, cropped from the sky', () => {
    const { container } = render(<Visual spec={{ type: 'cloud', cloud: 'cirrostratus' }} />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/Which cloud/)
    const [x, y, w, h] = container.querySelector('svg')!.getAttribute('viewBox')!.split(' ').map(Number)
    // centred on the cloud's box
    const [bx, by, bw, bh] = SKY_LAYOUT.cirrostratus.box
    expect(Math.abs(x + w / 2 - (bx + bw / 2))).toBeLessThan(1)
    expect(y).toBeLessThanOrEqual(by)
    expect(y + h).toBeGreaterThanOrEqual(by + bh)
    render(<CloudPicture id="cumulonimbus" label="tower" />)
    expect(screen.getByRole('img', { name: 'tower' })).toBeTruthy()
  })
  it('glossary meanings never give the name away', () => {
    for (const [name, def] of CLOUD_TERMS) for (const w of name.toLowerCase().split(' ')) expect(def.toLowerCase(), name).not.toContain(w)
  })
})
