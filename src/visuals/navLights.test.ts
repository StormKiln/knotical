import { describe, expect, it } from 'vitest'
import { lampsFor, seenFrom, MASTHEAD_H } from './NavLights'
import { LIGHT_CASES, lightWrongs } from './lightCases'

const ids = (v: Parameters<typeof seenFrom>[0], b: number) => seenFrom(v, b).map(l => l.id).sort()

describe('tricolour', () => {
  it('is one lantern at the masthead with nothing on the hull', () => {
    const l = lampsFor('tricolour')
    expect(l.map(x => x.id).sort()).toEqual(['green', 'red', 'stern'])
    for (const x of l) expect(x.h).toBeGreaterThan(MASTHEAD_H - 1)
    expect(l.some(x => x.id === 'masthead')).toBe(false)
  })
  it('shows only white from astern, only green from the starboard beam, red and green bow-on', () => {
    expect(ids('tricolour', 180)).toEqual(['stern'])
    expect(ids('tricolour', 90)).toEqual(['green'])
    expect(ids('tricolour', 270)).toEqual(['red'])
    expect(ids('tricolour', 0)).toEqual(['green', 'red'])
  })
})

describe('red over green', () => {
  it('adds two all-round masthead lights, red above green, to the hull lights', () => {
    const l = lampsFor('redgreen')
    const red = l.find(x => x.id === 'allred')!
    const green = l.find(x => x.id === 'allgreen')!
    expect(red.h).toBeGreaterThan(green.h)
    expect(l.some(x => x.id === 'masthead')).toBe(false)
    expect(l.filter(x => ['red', 'green', 'stern'].includes(x.id)).every(x => x.h < 2)).toBe(true)
  })
  it('both all-round lamps are visible from every bearing', () => {
    for (let b = 0; b < 360; b += 7.5) {
      const seen = ids('redgreen', b)
      expect(seen).toContain('allred')
      expect(seen).toContain('allgreen')
    }
  })
})

describe('power', () => {
  it('a motoring sailboat shows hull lights plus the masthead light, never the sailing-only lights', () => {
    expect(lampsFor('power').map(x => x.id).sort()).toEqual(['green', 'masthead', 'red', 'stern'])
  })
})

describe('light cases', () => {
  it('have unique answers and cover the new vessels', () => {
    expect(new Set(LIGHT_CASES.map(c => c.ans)).size).toBe(LIGHT_CASES.length)
    expect(LIGHT_CASES.some(c => c.vessel === 'tricolour')).toBe(true)
    expect(LIGHT_CASES.some(c => c.vessel === 'redgreen')).toBe(true)
  })
  it('never offer a plain “under sail” answer that is also true of a tricolour or red-over-green boat', () => {
    for (const c of LIGHT_CASES) {
      const w = lightWrongs(c)
      expect(w.length).toBeGreaterThanOrEqual(3)
      expect(w.some(x => x.ans === c.ans)).toBe(false)
      if (c.vessel === 'tricolour' || c.vessel === 'redgreen') expect(w.some(x => x.vessel === 'sail' && x.heading === c.heading)).toBe(false)
    }
  })
  it('the aspect of each case shows lights consistent with its heading', () => {
    for (const c of LIGHT_CASES) {
      for (let k = 0; k < 20; k++) {
        const seen = ids(c.vessel, c.aspect())
        if (c.heading === 'towards') expect(seen).toEqual(expect.arrayContaining(['green', 'red']))
        if (c.heading === 'leftToRight') expect(seen.includes('green') && !seen.includes('red')).toBe(true)
        if (c.heading === 'rightToLeft') expect(seen.includes('red') && !seen.includes('green')).toBe(true)
      }
    }
  })
})
