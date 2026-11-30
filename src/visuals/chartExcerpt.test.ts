import { describe, expect, it } from 'vitest'
import { EXCERPT_CHART, EXCERPT_IDS, EXCERPT_PARTS, excerptX, excerptY, stepPart } from './chartExcerpt'

describe('chart excerpt parts (#423)', () => {
  it('covers the parts the issue asks for, each once', () => {
    expect(new Set(EXCERPT_IDS).size).toBe(EXCERPT_IDS.length)
    for (const id of [
      'title',
      'scale',
      'datum',
      'soundings',
      'rose',
      'edition',
    ])
      expect(EXCERPT_IDS).toContain(id)
  })

  it('keeps every spot inside the 600 x 420 picture and well apart from the others', () => {
    for (const p of EXCERPT_PARTS) {
      expect(p.x).toBeGreaterThan(0)
      expect(p.x).toBeLessThan(600)
      expect(p.y).toBeGreaterThan(0)
      expect(p.y).toBeLessThan(420)
      expect(p.def.length).toBeGreaterThan(20)
    }
    for (const a of EXCERPT_PARTS)
      for (const b of EXCERPT_PARTS)
        if (a !== b)
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(40)
  })

  it('leaves out the disputed large-versus-small label for 1:40 000', () => {
    const scale = EXCERPT_PARTS.find((p) => p.id === 'scale')!
    expect(scale.def).not.toMatch(/fairly (large|small)/i)
    expect(scale.def).toContain('1:40 000')
  })

  it('draws a minute of longitude narrower than a minute of latitude, by cos(latitude), as on a Mercator chart', () => {
    const { lat, lon } = EXCERPT_CHART
    const latMin = excerptY(lat[0]) - excerptY(lat[0] + 1)
    const lonMin = excerptX(lon[0]) - excerptX(lon[0] + 1)
    const midLat = 45 + (lat[0] + lat[1]) / 120
    expect(lonMin / latMin).toBeCloseTo(Math.cos((midLat * Math.PI) / 180), 2)
    // and the scales fill the chart's edges
    expect(excerptY(lat[0])).toBeCloseTo(EXCERPT_CHART.y1, 6)
    expect(excerptY(lat[1])).toBeCloseTo(EXCERPT_CHART.y0, 6)
    expect(excerptX(lon[0])).toBeCloseTo(EXCERPT_CHART.x1, 6)
    expect(excerptX(lon[1])).toBeCloseTo(EXCERPT_CHART.x0, 0)
  })

  it('steps through the list and wraps round', () => {
    expect(stepPart(null, 1)).toBe(EXCERPT_IDS[0])
    expect(stepPart(null, -1)).toBe(EXCERPT_IDS.at(-1))
    expect(stepPart(EXCERPT_IDS.at(-1)!, 1)).toBe(EXCERPT_IDS[0])
    expect(stepPart(EXCERPT_IDS[0], -1)).toBe(EXCERPT_IDS.at(-1))
    expect(stepPart('scale', 1)).toBe('datum')
  })
})
