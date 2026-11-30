import { describe, expect, it } from 'vitest'
import { ALARM_AT, CLEAR, NONE, advance, anyBurning, cabinStatus, cockpitStatus, isAlarming, levelWord, phase, settled, tick, type Settings } from './coGas'

const on = (...k: (keyof Settings['sources'])[]): Settings => ({ ...NONE, sources: { ...NONE.sources, ...Object.fromEntries(k.map(x => [x, true])) } })

describe('CO illustration', () => {
  it('stays clear with nothing burning', () => {
    expect(advance(CLEAR, NONE, 100)).toEqual(CLEAR)
    expect(phase(CLEAR, NONE)).toBe('none')
    expect(anyBurning(NONE)).toBe(false)
  })
  it('builds up in a shut cabin with fuel burning, and the alarm chirps past the threshold', () => {
    const s = on('stove')
    expect(tick(CLEAR, s).cabin).toBeGreaterThan(0)
    const g = advance(CLEAR, s, 200)
    expect(g.cabin).toBeGreaterThanOrEqual(ALARM_AT)
    expect(isAlarming(g, s)).toBe(true)
    expect(phase(g, s)).toBe('alarm')
  })
  it('without an alarm the same cabin warns nobody', () => {
    const s = { ...on('stove'), alarmFitted: false }
    const g = advance(CLEAR, s, 200)
    expect(isAlarming(g, s)).toBe(false)
    expect(phase(g, s)).toBe('unwarned')
    expect(cabinStatus(g, s)).toMatch(/seasickness/)
  })
  it('ventilation slows the build-up and lowers where it settles', () => {
    const s = on('engine')
    const open = { ...s, hatchOpen: true }
    const both = { ...open, ventilated: true }
    expect(settled(open).cabin).toBeLessThan(settled(s).cabin)
    expect(settled(both).cabin).toBeLessThan(settled(open).cabin)
    expect(advance(CLEAR, open, 5).cabin).toBeLessThan(advance(CLEAR, s, 5).cabin)
  })
  it('opening the hatches after a build-up clears the cabin', () => {
    const shut = on('heater')
    const g = advance(CLEAR, shut, 200)
    const off = advance(g, NONE, 200)
    expect(off.cabin).toBeLessThan(g.cabin)
    expect(advance(g, { ...NONE, hatchOpen: true, ventilated: true }, 60).cabin).toBeLessThan(ALARM_AT)
  })
  it('more sources build faster than one', () => {
    expect(advance(CLEAR, on('engine', 'generator'), 4).cabin).toBeGreaterThan(advance(CLEAR, on('engine'), 4).cabin)
  })
  it('the engine and the generator blow exhaust back into the cockpit; only the engine is the station wagon effect', () => {
    const g = advance(CLEAR, on('engine'), 30)
    expect(g.cockpit).toBeGreaterThan(1)
    expect(cockpitStatus(g, on('engine'))).toMatch(/station wagon effect/)
    const gen = advance(CLEAR, on('generator'), 30)
    expect(gen.cockpit).toBeGreaterThan(1)
    expect(cockpitStatus(gen, on('generator'))).toMatch(/blowing back into the cockpit.*generator runs/)
    expect(cockpitStatus(gen, on('generator'))).not.toMatch(/station wagon/)
    expect(advance(CLEAR, on('stove', 'heater'), 30).cockpit).toBe(0)
    expect(cockpitStatus(g, NONE)).toBeNull()
  })
  it('never lets ventilation stand in for an alarm', () => {
    for (const src of ['engine', 'generator', 'stove', 'heater'] as const) {
      const s = { ...on(src), hatchOpen: true, ventilated: true, alarmFitted: false }
      for (const t of [1, 5, 1000]) expect(cabinStatus(advance(CLEAR, s, t), s)).toMatch(/only an alarm detects CO/i)
    }
    const fitted = { ...on('heater'), hatchOpen: true, ventilated: true }
    expect(cabinStatus(settled(fitted), fitted)).toMatch(/gas is still there/)
  })
  it('the cockpit clears once the engine stops', () => {
    const g = advance(CLEAR, on('engine'), 30)
    expect(advance(g, NONE, 100).cockpit).toBeLessThan(1)
  })
  it('levels stay within bounds and the end state is reached', () => {
    const s = on('engine', 'generator', 'stove', 'heater')
    const g = settled(s)
    expect(g.cabin).toBeLessThanOrEqual(100)
    expect(g.cabin).toBe(100)
    expect(settled(NONE)).toEqual(CLEAR)
  })
  it('uses plain words for levels', () => {
    expect(levelWord(0)).toBe('clear')
    expect(levelWord(10)).toBe('building')
    expect(levelWord(ALARM_AT)).toBe('past the alarm level')
    expect(levelWord(ALARM_AT, 'cockpit')).toBe('high')
  })
})
