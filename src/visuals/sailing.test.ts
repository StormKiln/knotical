import { describe, expect, it } from 'vitest'
import { BANDS, NO_GO, POINTS, headingFor, pointOfSail, tackOf, trim, twa } from './sailing'
import { NO_GO as TELLTALE_NO_GO } from './telltales'

// Section I Part E, slides 14, 16, 18–21: no-sail zone about 45° each side (~90° total), close-hauled at its edge,
// close reach ~50–80°, beam reach ~80–100°, broad reach ~100–160°, run ~160–180°.
describe('points of sail bands (Section I Part E)', () => {
  it('puts the no-go zone at 45° either side of the wind', () => {
    expect(NO_GO).toBe(45)
    for (const a of [0, 10, 30, 40, 44]) {
      expect(pointOfSail(a)).toBe('In irons (no-go zone)')
      expect(pointOfSail(360 - a)).toBe('In irons (no-go zone)')
    }
  })

  it('names each band at its edges', () => {
    const cases: [number, string][] = [
      [45, 'Close-hauled'],
      [49, 'Close-hauled'],
      [50, 'Close reach'],
      [79, 'Close reach'],
      [80, 'Beam reach'],
      [100, 'Beam reach'],
      [101, 'Broad reach'],
      [159, 'Broad reach'],
      [160, 'Running'],
      [180, 'Running'],
    ]
    for (const [a, name] of cases) {
      expect(pointOfSail(a)).toBe(name)
      expect(pointOfSail(360 - a)).toBe(name)
    }
  })

  it('has one gap-free table from 0 to 180°', () => {
    expect(BANDS[0].from).toBe(0)
    expect(BANDS[BANDS.length - 1].to).toBe(180)
    for (let i = 1; i < BANDS.length; i++) expect(BANDS[i].from).toBe(BANDS[i - 1].to)
  })

  it('shares the no-go angle with the telltale explainer', () => {
    expect(TELLTALE_NO_GO).toBe(NO_GO)
  })

  it('generated headings always classify to the requested point and tack', () => {
    for (let i = 0; i < 400; i++) {
      for (const p of POINTS) {
        for (const t of ['port', 'starboard'] as const) {
          const h = headingFor(p, t)
          expect(pointOfSail(h)).toBe(p)
          if (p !== 'Running') expect(tackOf(h)).toBe(t)
          expect(twa(h)).toBeGreaterThanOrEqual(NO_GO)
        }
      }
    }
  })

  it('luffs the sails only inside the no-go zone', () => {
    expect(trim(44).luffing).toBe(true)
    expect(trim(45).luffing).toBe(false)
  })
})
