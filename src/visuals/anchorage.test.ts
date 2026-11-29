import { describe, expect, it } from 'vitest'
import { BOAT, FT, ROCK, SPOTS, bestCases, cases, singleFailCases, WRECK, bottomAt, checkSpot, depthAt, onLand, spotById, swingRadius, type Conditions } from './anchorage'
import { scopeRule } from '../content/terms'
import { anchorageBestQ, anchorageFailQ } from '../content/sectionsE'

const base: Conditions = { situation: 'overnight', anchor: 'plough', wind: 0, level: 'none' }
const status = (p: { x: number; y: number }, c: Partial<Conditions> = {}) => Object.fromEntries(checkSpot(p, { ...base, ...c }).verdicts.map(v => [v.id, v.status]))

describe('pick the anchorage: checkSpot (#241)', () => {
  it('passes a good spot on every consideration', () => {
    const r = checkSpot(spotById('A').at, base)
    expect(r.ok).toBe(true)
    expect(r.verdicts.map(v => v.id)).toEqual(['depth', 'bottom', 'obstructions', 'swing', 'shelter'])
  })

  it('sizes the swing circle from the course scope, the tide and the bow, plus the boat', () => {
    const d = depthAt(spotById('A').at)
    expect(swingRadius(d, base)).toBe(Math.round((d + BOAT.bow) * scopeRule('overnight').course) + BOAT.loa)
    expect(swingRadius(d, { situation: 'rough', level: 'tidal' })).toBeGreaterThan(swingRadius(d, base))
    expect(swingRadius(d, { situation: 'lunch', level: 'none' })).toBeLessThan(swingRadius(d, base))
  })

  it('fails depth in shoal water, and when the water is too deep for the rode aboard', () => {
    expect(status(spotById('G').at).depth).toBe('fail')
    // deep water at the mouth: high wind and waves at 7:1 with a tide needs more than 200 ft
    const deep = { x: 440, y: 548 }
    expect(depthAt(deep) + 5 + BOAT.bow).toBeGreaterThan(BOAT.rode / 7)
    expect(checkSpot(deep, { ...base, situation: 'rough', level: 'tidal' }).verdicts[0].text).toMatch(/Too deep/)
  })

  it('judges the bottom from slide 9 for the anchor aboard', () => {
    const weed = spotById('D').at
    expect(bottomAt(weed)).toBe('Wd')
    expect(status(weed, { anchor: 'fluke' }).bottom).toBe('fail')
    expect(status(weed, { anchor: 'plough' }).bottom).toBe('pass')
    expect(status(spotById('A').at, { anchor: 'kedge' }).bottom).toBe('fail')
    expect(status({ x: ROCK.x + 30, y: ROCK.y + 20 }, { anchor: 'claw' }).bottom).toBe('warn')
  })

  it('finds obstructions inside the swing circle: the wreck, the rock and the cable', () => {
    expect(checkSpot({ x: WRECK.x + 20, y: WRECK.y + 20 }, base).verdicts[2].text).toMatch(/wreck/)
    expect(checkSpot({ x: ROCK.x - 40, y: ROCK.y }, base).verdicts[2].text).toMatch(/rock/)
    expect(checkSpot(spotById('F').at, base).verdicts[2].text).toMatch(/cable/)
  })

  it('fails swing room near the shore and over another boat’s circle', () => {
    expect(status(spotById('C').at, { level: 'tidal' }).swing).toBe('fail')
    expect(checkSpot({ x: 290, y: 250 }, { ...base, situation: 'lunch' }).verdicts[3].text).toMatch(/shore|anchored boat/)
  })

  it('turns a sheltered spot into a lee-shore warning when the wind comes round', () => {
    const a = spotById('A').at
    expect(status(a, { wind: 0 }).shelter).toBe('pass')
    expect(status(a, { wind: 180 }).shelter).toBe('fail')
    expect(checkSpot(a, { ...base, wind: 180 }).verdicts[4].text).toMatch(/Lee shore/)
  })

  it('keeps every lettered spot in the water', () => {
    for (const s of SPOTS) expect(onLand(s.at), s.id).toBe(false)
    expect(FT).toBe(2)
  })
})

describe('pick the anchorage: questions (#241)', () => {
  it('has cases for both question types', () => {
    expect(cases()).toHaveLength(3 * 2 * 4 * 8)
    expect(bestCases().length).toBeGreaterThan(20)
    expect(singleFailCases().length).toBeGreaterThan(20)
    expect(new Set(singleFailCases().map(k => k.spot.fails[0])).size).toBeGreaterThanOrEqual(3)
  })

  it('“which spot is best” has exactly one spot that passes every check', () => {
    for (let i = 0; i < 200; i++) {
      const q = anchorageBestQ()
      if (q.kind !== 'mcq' || q.visual?.type !== 'anchorage') throw new Error('expected an anchorage mcq')
      expect(q.visual.letters).toHaveLength(4)
      expect(new Set(q.options).size).toBe(4)
      expect(q.key).toBe('anchorage:best')
    }
    for (const k of bestCases()) {
      expect(k.best.check.ok).toBe(true)
      for (const b of k.bad) expect(b.check.ok).toBe(false)
    }
  })

  it('“which does it fail” names the single failing consideration', () => {
    for (let i = 0; i < 200; i++) {
      const q = anchorageFailQ()
      if (q.kind !== 'mcq' || q.visual?.type !== 'anchorage') throw new Error('expected an anchorage mcq')
      expect(q.visual.circle).toBeDefined()
      expect(new Set(q.options).size).toBe(4)
    }
    for (const k of singleFailCases()) expect(k.spot.check.verdicts.filter(v => v.status !== 'pass')).toHaveLength(1)
  })
})

it('builds the question cases once, on first use (#293)', () => {
  expect(cases()).toBe(cases())
  expect(bestCases()).toBe(bestCases())
  expect(singleFailCases()).toBe(singleFailCases())
})
