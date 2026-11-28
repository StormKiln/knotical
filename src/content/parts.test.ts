import { describe, expect, it } from 'vitest'
import { PARTS } from './parts'

/** Distance from (px, py) to the segment (x1, y1)–(x2, y2). */
function toSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1
  const dy = y2 - y1
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
}

const at = (id: string) => {
  const p = PARTS.find(q => q.id === id)
  if (!p) throw new Error(`no part ${id}`)
  return p
}

describe('boat diagram hotspots', () => {
  it('have unique ids and names', () => {
    expect(new Set(PARTS.map(p => p.id)).size).toBe(PARTS.length)
    expect(new Set(PARTS.map(p => p.name)).size).toBe(PARTS.length)
  })

  it('keep every pair of dots apart', () => {
    for (const a of PARTS) for (const b of PARTS) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id}–${b.id}`).toBeGreaterThanOrEqual(24)
  })

  // the lines these parts are drawn with in BoatProfile.tsx (#75)
  it('sit on the lines they name', () => {
    const b = at('backstay')
    expect(toSegment(b.x, b.y, 441, 46, 142, 430)).toBeLessThan(4)
    const o = at('outhaul')
    expect(toSegment(o.x, o.y, 232, 349, 210, 354)).toBeLessThan(6)
    const v = at('vang')
    expect(toSegment(v.x, v.y, 380, 353, 438, 392)).toBeLessThan(4)
    const s = at('sheet')
    expect(toSegment(s.x, s.y, 250, 357, 252, 394)).toBeLessThan(4)
    const w = at('winch')
    expect(w.x >= 275 && w.x <= 289 && w.y >= 412 && w.y <= 426).toBe(true)
    const l = at('luff')
    expect(Math.abs(l.x - 436)).toBeLessThan(8)
    const t = at('tack')
    expect(Math.hypot(t.x - 436, t.y - 345)).toBeLessThan(22)
  })

  it('gives the pintle and gudgeon their own dots', () => {
    expect(PARTS.some(p => p.id === 'gudgeons')).toBe(false)
    expect(Math.hypot(at('pintle').x - at('gudgeon').x, at('pintle').y - at('gudgeon').y)).toBeGreaterThan(40)
  })
})
