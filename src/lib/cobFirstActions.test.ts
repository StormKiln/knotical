import { describe, expect, it } from 'vitest'
import { COB_ROLES } from '../content/terms'
import { DRILL_ROLES, assign, clock, debrief, holders, isRunning, newDrill, nextOpen, roleOf, secs, start, type Drill } from './cobFirstActions'

const running = (size: 3 | 4 | 5 = 3, saw = 0): Drill => start(newDrill(size, saw), 1000)

describe('COB first-actions drill (#415)', () => {
  it('uses the lesson’s three roles, with every reminder in the lesson’s words', () => {
    expect(DRILL_ROLES.map(r => r.name)).toEqual(COB_ROLES.map(([n]) => n))
    for (const [i, r] of DRILL_ROLES.entries()) for (const duty of r.duties) expect(COB_ROLES[i][1].toLowerCase()).toContain(duty.toLowerCase())
  })

  it('deals a crew of 3 to 5', () => {
    for (const n of [3, 4, 5] as const) expect(newDrill(n, 0).crew).toHaveLength(n)
  })

  it('ignores naming before the alarm', () => {
    const d = newDrill(3, 0)
    expect(assign(d, 'spotter', 'ash', 5)).toBe(d)
  })

  it('asks for the spotter, then the helm, then crew for everyone left, and times each from the alarm', () => {
    let d = running(4)
    expect(nextOpen(d)).toBe('spotter')
    d = assign(d, 'spotter', 'ash', 3000)
    expect(nextOpen(d)).toBe('helm')
    d = assign(d, 'helm', 'bea', 4500)
    expect(nextOpen(d)).toBe('crew')
    d = assign(d, 'crew', 'cal', 6000)
    expect(isRunning(d)).toBe(true)
    d = assign(d, 'crew', 'dev', 7000)
    expect(holders(d, 'crew')).toEqual(['cal', 'dev'])
    expect(d.finishedAt).toBe(7000)
    expect(d.placed.ash.at).toBe(2000)
    expect(d.placed.dev.at).toBe(6000)
    expect(assign(d, 'helm', 'cal', 9000)).toBe(d)
  })

  it('is not done while everyone is crew: it still needs a spotter and a helm', () => {
    let d = running(3)
    for (const id of ['ash', 'bea', 'cal']) d = assign(d, 'crew', id, 2000)
    expect(isRunning(d)).toBe(true)
    expect(nextOpen(d)).toBe('spotter')
  })

  it('keeps one helm: naming another leaves the previous holder with no role', () => {
    let d = running()
    d = assign(d, 'helm', 'ash', 2000)
    d = assign(d, 'helm', 'bea', 2500)
    expect(holders(d, 'helm')).toEqual(['bea'])
    expect(roleOf(d, 'ash')).toBeUndefined()
  })

  it('lets spare crew be extra spotters, as the lesson allows, without moving the first spotter', () => {
    let d = running(4)
    d = assign(d, 'spotter', 'ash', 2000)
    d = assign(d, 'helm', 'bea', 2500)
    d = assign(d, 'spotter', 'cal', 3000)
    expect(holders(d, 'spotter')).toEqual(['ash', 'cal'])
    expect(nextOpen(d)).toBe('crew')
    d = assign(d, 'crew', 'dev', 3500)
    expect(d.finishedAt).toBe(3500)
    expect(debrief(d).every(x => x.tone === 'ok')).toBe(true)
  })

  it('still needs someone on crew when everyone else is a spotter', () => {
    let d = running(3)
    d = assign(d, 'spotter', 'ash', 2000)
    d = assign(d, 'helm', 'bea', 2500)
    d = assign(d, 'spotter', 'cal', 3000)
    expect(isRunning(d)).toBe(true)
    expect(nextOpen(d)).toBe('crew')
  })

  it('moves a person who already holds a role, leaving the old role open', () => {
    let d = running()
    d = assign(d, 'spotter', 'ash', 2000)
    d = assign(d, 'helm', 'ash', 3000)
    expect(roleOf(d, 'ash')?.id).toBe('helm')
    expect(holders(d, 'spotter')).toEqual([])
    expect(nextOpen(d)).toBe('spotter')
  })

  it('formats the clock and seconds', () => {
    expect(clock(0)).toBe('0:00')
    expect(clock(65_400)).toBe('1:05')
    expect(secs(6449)).toBe('6.4')
  })
})

describe('debrief', () => {
  it('flags no spotter while others were named first, and a spotter who was not the one who saw them go', () => {
    let d = running(3, 2)
    d = assign(d, 'helm', 'bea', 3000)
    d = assign(d, 'crew', 'cal', 4000)
    d = assign(d, 'spotter', 'ash', 7400)
    expect(d.finishedAt).not.toBeNull()
    const f = debrief(d)
    expect(f[0]).toEqual({ tone: 'slip', text: expect.stringContaining('No spotter for 6.4 s') })
    expect(f.some(x => x.tone === 'slip' && /Cal saw the person go/.test(x.text))).toBe(true)
  })
  it('is all clear when the one who saw them go is named spotter first', () => {
    let d = running(5, 0)
    d = assign(d, 'spotter', 'ash', 2000)
    d = assign(d, 'helm', 'bea', 3000)
    for (const id of ['cal', 'dev', 'eli']) d = assign(d, 'crew', id, 4000)
    const f = debrief(d)
    expect(f.every(x => x.tone === 'ok')).toBe(true)
    expect(f[0].text).toMatch(/Spotter named first, after 1.0 s/)
  })
  it('flags a spotter who changed', () => {
    let d = running(3, 0)
    d = assign(d, 'spotter', 'bea', 2000)
    d = assign(d, 'spotter', 'ash', 3000)
    d = assign(d, 'helm', 'bea', 3500)
    d = assign(d, 'crew', 'cal', 4000)
    const f = debrief(d)
    expect(f.some(x => x.tone === 'slip' && /Bea, the first spotter, was moved to another role/.test(x.text))).toBe(true)
    expect(f.some(x => x.tone === 'slip' && /Ash saw the person go/.test(x.text))).toBe(true)
  })
})
