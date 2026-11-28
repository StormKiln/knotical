import { describe, expect, it } from 'vitest'
import { DECK_PARTS, HIT_RADIUS, PARTS, RIG_FRONT_PARTS, nearestPart } from './parts'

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

  it('has the course deck’s side-view parts, and tells the two kinds of telltale apart (#101, #118)', () => {
    for (const id of ['toerail', 'transom', 'foredeck', 'shroudtelltales']) expect(at(id)).toBeTruthy()
    expect(at('telltales').ask).not.toBe(at('shroudtelltales').ask)
    // the transom dot sits on the drawn transom face (140,428)–(152,480), just aft of the stern dot
    expect(toSegment(at('transom').x, at('transom').y, 140, 428, 161, 478)).toBeLessThan(8)
  })

  it('gives the pintle and gudgeon their own dots', () => {
    expect(PARTS.some(p => p.id === 'gudgeons')).toBe(false)
    expect(Math.hypot(at('pintle').x - at('gudgeon').x, at('pintle').y - at('gudgeon').y)).toBeGreaterThan(40)
  })
})

describe('overlapping tap areas (#82)', () => {
  it('resolve every point of every overlap to the nearer dot', () => {
    let overlaps = 0
    for (const a of PARTS)
      for (const b of PARTS) {
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (a === b || d >= 2 * HIT_RADIUS) continue
        overlaps++
        // sample along the line between the dots and a little off it
        for (let t = 0; t <= 1; t += 0.05) {
          for (const off of [0, 6, -6]) {
            const x = a.x + (b.x - a.x) * t - ((b.y - a.y) / d) * off
            const y = a.y + (b.y - a.y) * t + ((b.x - a.x) / d) * off
            const hit = nearestPart(PARTS, x, y)
            const da = Math.hypot(a.x - x, a.y - y)
            const db = Math.hypot(b.x - x, b.y - y)
            if (Math.abs(da - db) < 1e-6) continue
            const nearest = PARTS.reduce((m, p) => (Math.hypot(p.x - x, p.y - y) < Math.hypot(m.x - x, m.y - y) ? p : m))
            // ties between dots are not interesting: compare distances, not ids
            const dist = (q: { x: number; y: number } | null) => Math.hypot(q!.x - x, q!.y - y)
            expect(dist(hit), `${a.id}/${b.id} at ${x.toFixed(1)},${y.toFixed(1)}`).toBeCloseTo(dist(nearest), 9)
            // and never a dot farther away than either of the pair whose areas overlap here
            expect(dist(hit)).toBeLessThanOrEqual(Math.min(da, db) + 1e-9)
          }
        }
      }
    expect(overlaps).toBeGreaterThan(0)
  })

  it('picks the right dot for the known close pairs when tapped on it', () => {
    for (const p of PARTS) expect(nearestPart(PARTS, p.x, p.y)?.id).toBe(p.id)
    const tack = at('tack')
    const goose = at('gooseneck')
    // just on the tack's side of the midpoint, still inside both areas
    const mid = { x: (tack.x + goose.x) / 2, y: (tack.y + goose.y) / 2 }
    expect(nearestPart(PARTS, mid.x + (tack.x - mid.x) * 0.3, mid.y + (tack.y - mid.y) * 0.3)?.id).toBe('tack')
  })

  it('ignores taps outside every tap area and respects a filtered set', () => {
    expect(nearestPart(PARTS, 0, 0)).toBeNull()
    const some = PARTS.filter(p => p.id !== 'tack')
    const t = at('tack')
    expect(nearestPart(some, t.x, t.y)?.id).not.toBe('tack')
  })
})

describe('deck plan and bow-on rig hotspots (#101, #119)', () => {
  for (const [name, parts] of [
    ['deck', DECK_PARTS],
    ['rig front', RIG_FRONT_PARTS],
  ] as const) {
    it(`${name}: unique, spaced, and each resolves to itself`, () => {
      expect(new Set(parts.map(p => p.id)).size).toBe(parts.length)
      for (const a of parts) for (const b of parts) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id}–${b.id}`).toBeGreaterThanOrEqual(24)
      for (const p of parts) expect(nearestPart(parts, p.x, p.y)?.id).toBe(p.id)
      for (const p of parts) expect(p.def.length).toBeGreaterThan(10)
    })
  }
  it('uses the side view’s wording for parts it shares with it', () => {
    for (const p of [...DECK_PARTS, ...RIG_FRONT_PARTS]) {
      const side = PARTS.find(q => q.id === p.id)
      if (side) expect([p.name, p.def]).toEqual([side.name, side.def])
    }
  })
  it('the deck plan has every top-view area from the course deck', () => {
    for (const id of ['foredeck', 'cabin', 'hatch', 'cockpit', 'lazarette', 'transom']) expect(DECK_PARTS.some(p => p.id === id), id).toBe(true)
  })
})
