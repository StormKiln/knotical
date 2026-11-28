import { describe, expect, it } from 'vitest'
import { checkLights, gradeId, SITUATIONS, type LightSituation } from './lightRules'

const ok = (s: LightSituation, ...on: Parameters<typeof checkLights>[1][number][]) => checkLights(s, on)

describe('checkLights', () => {
  it('accepts every listed answer for every situation', () => {
    for (const [s, r] of Object.entries(SITUATIONS)) for (const v of r.valid) expect(checkLights(s as LightSituation, v).ok, `${s}: ${v}`).toBe(true)
  })

  it('sailing at 8 m: hull lights, tricolour, or hull lights with red over green', () => {
    expect(ok('sailing', 'sidelights', 'stern').ok).toBe(true)
    expect(ok('sailing', 'tricolour').ok).toBe(true)
    expect(ok('sailing', 'stern', 'redgreen', 'sidelights').ok).toBe(true)
  })

  it('tricolour with the hull lights is an error', () => {
    const r = ok('sailing', 'tricolour', 'sidelights', 'stern')
    expect(r.ok).toBe(false)
    expect(r.problems.join(' ')).toMatch(/one or the other/)
  })

  it('masthead light while sailing says you are under power', () => {
    const r = ok('sailing', 'sidelights', 'stern', 'masthead')
    expect(r.ok).toBe(false)
    expect(r.problems).toContain('Masthead light while sailing: that says you’re under power.')
  })

  it('red over green without the hull lights is an error', () => {
    expect(ok('sailing', 'redgreen').problems.join(' ')).toMatch(/in addition to the sidelights/)
  })

  it('engine in gear: sidelights, sternlight and masthead; the tricolour must be off', () => {
    expect(ok('motoring', 'sidelights', 'stern', 'masthead').ok).toBe(true)
    expect(ok('motoring', 'sidelights', 'allround').ok).toBe(true)
    const tri = ok('motoring', 'tricolour')
    expect(tri.ok).toBe(false)
    expect(tri.problems.join(' ')).toMatch(/Turn it off once the engine is in gear/)
    const triMast = ok('motoring', 'tricolour', 'masthead')
    expect(triMast.problems.join(' ')).toMatch(/never together/)
    const rg = ok('motoring', 'sidelights', 'stern', 'masthead', 'redgreen')
    expect(rg.problems.join(' ')).toMatch(/I am sailing/)
    expect(ok('motoring', 'sidelights', 'stern').problems).toEqual(['Missing: the masthead light.'])
    expect(ok('motoring', 'sidelights', 'stern', 'masthead', 'allround').problems.join(' ')).toMatch(/replaces both/)
  })

  it('at anchor: the anchor light only', () => {
    expect(ok('anchored', 'allround').ok).toBe(true)
    const r = ok('anchored', 'allround', 'sidelights', 'stern')
    expect(r.ok).toBe(false)
    expect(r.problems[0]).toMatch(/Running lights at anchor/)
  })

  it('rowing or a 6 m daysailer: a flashlight ready, or the deck’s all-round white', () => {
    expect(ok('rowing', 'torch').ok).toBe(true)
    expect(ok('rowing', 'allround').ok).toBe(true)
    expect(ok('daysailer', 'torch').ok).toBe(true)
    expect(ok('daysailer', 'allround').ok).toBe(true)
    expect(ok('daysailer', 'masthead').ok).toBe(false)
  })

  it('every wrong answer gets at least one explanation', () => {
    const all = ['sidelights', 'stern', 'masthead', 'tricolour', 'redgreen', 'allround', 'torch'] as const
    for (const s of Object.keys(SITUATIONS) as LightSituation[]) {
      for (let m = 0; m < 1 << all.length; m++) {
        const on = all.filter((_, i) => m & (1 << i))
        const r = checkLights(s, on)
        if (!r.ok) expect(r.problems.length, `${s}: ${on}`).toBeGreaterThan(0)
      }
    }
  })
})

describe('gradeId', () => {
  it('needs both parts for a moving vessel', () => {
    expect(gradeId({ vessel: 'power', heading: 'towards' }, 'power', 'towards')).toEqual({ what: true, heading: true })
    expect(gradeId({ vessel: 'tricolour', heading: 'leftToRight' }, 'sail', 'leftToRight')).toEqual({ what: false, heading: true })
  })
  it('accepts anchor or tricolour-from-astern for a lone high white light', () => {
    expect(gradeId({ vessel: 'anchor', heading: 'away' }, 'anchor', 'stopped')).toEqual({ what: true, heading: true })
    expect(gradeId({ vessel: 'anchor', heading: 'away' }, 'tricolour', 'away')).toEqual({ what: true, heading: true })
    expect(gradeId({ vessel: 'anchor', heading: 'away' }, 'power', 'towards')).toEqual({ what: false, heading: false })
  })
})
