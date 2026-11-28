import { describe, expect, it } from 'vitest'
import { CHOICES, GUST_FRONT, KNOCKDOWN, SQUALL_STAGES, heelFor, squallMoment, warningUsed } from './squall'
import { EXCESSIVE_HEEL } from './heel'
import { windCategory } from '../components/widgets/Safety'

describe('the thunderstorm approach model (#214)', () => {
  it('has six stages in time order, the gust front at T 0', () => {
    expect(SQUALL_STAGES.map(s => s.id)).toEqual(['towers', 'anvil', 'calm', 'gustfront', 'rain', 'passed'])
    for (let i = 1; i < SQUALL_STAGES.length; i++) expect(SQUALL_STAGES[i].t).toBeGreaterThan(SQUALL_STAGES[i - 1].t)
    expect(SQUALL_STAGES[GUST_FRONT].t).toBe(0)
    // the course's 15–30 minute warning starts with the towers
    expect(-SQUALL_STAGES[0].t).toBeGreaterThanOrEqual(15)
    expect(-SQUALL_STAGES[0].t).toBeLessThanOrEqual(30)
  })
  it('gives each stage the deck’s sign and an action', () => {
    const by = Object.fromEntries(SQUALL_STAGES.map(s => [s.id, s]))
    expect(by.towers.sign).toMatch(/west/)
    expect(by.anvil.sign).toMatch(/anvil/)
    expect(by.anvil.sign).toMatch(/static/)
    expect(by.anvil.action).toMatch(/^Get the sails down/)
    expect(by.calm.sign).toMatch(/calm/)
    expect(by.calm.sign).toMatch(/dark/)
    for (const s of SQUALL_STAGES) expect(s.action.length, s.id).toBeGreaterThan(20)
  })
  it('wind: light before, the calm, then gale-force gusts at the gust front, easing after', () => {
    const [towers, anvil, calm, front, rain, passed] = SQUALL_STAGES
    expect(towers.wind).toBeLessThan(12)
    expect(calm.gust).toBeLessThan(anvil.gust)
    expect(front.gust).toBeGreaterThanOrEqual(34)
    expect(windCategory(front.gust).name).toBe('Gale warning')
    expect(rain.gust).toBeLessThanOrEqual(front.gust)
    expect(passed.gust).toBeLessThan(rain.gust)
    expect(front.from).not.toBe(towers.from)
  })
  it('visibility drops in the rain and returns after; static and lightning only around the storm', () => {
    expect(SQUALL_STAGES.map(s => s.visibility)).toEqual(['good', 'good', 'fair', 'fair', 'poor', 'good'])
    expect(SQUALL_STAGES[0].static).toBe(false)
    expect(SQUALL_STAGES[1].static && SQUALL_STAGES[1].lightning).toBe(true)
    expect(SQUALL_STAGES[GUST_FRONT].darkLine).toBe(1)
    expect(SQUALL_STAGES[GUST_FRONT + 1].rain).toBe(1)
  })
  it('heel at the gust: full sail is knocked down, a reef is excessive, bare poles stay upright', () => {
    const g = SQUALL_STAGES[GUST_FRONT].gust
    expect(heelFor('sail', g)).toBeGreaterThanOrEqual(KNOCKDOWN)
    expect(heelFor('reef', g)).toBeGreaterThan(EXCESSIVE_HEEL)
    expect(heelFor('reef', g)).toBeLessThan(KNOCKDOWN)
    expect(heelFor('down', g)).toBeLessThan(10)
    // before the storm, full sail is comfortable
    expect(heelFor('sail', SQUALL_STAGES[0].gust)).toBeLessThan(EXCESSIVE_HEEL)
  })
  it('a decision counts from the stage it is made at, and only before the gust front', () => {
    expect(squallMoment(GUST_FRONT).knockdown).toBe(true)
    expect(squallMoment(GUST_FRONT, { choice: 'down', at: 1 })).toMatchObject({ rig: 'down', knockdown: false })
    expect(squallMoment(0, { choice: 'down', at: 1 }).rig).toBe('sail')
    expect(squallMoment(GUST_FRONT, { choice: 'down', at: GUST_FRONT }).knockdown).toBe(true)
    expect(squallMoment(GUST_FRONT + 1, { choice: 'down', at: 2 }).rig).toBe('down')
    expect(warningUsed(1)).toBe(20)
    expect(warningUsed(2)).toBe(8)
  })
  it('offers the issue’s three decisions', () => {
    expect(CHOICES.map(c => c.id)).toEqual(['sail', 'reef', 'down'])
  })
})
