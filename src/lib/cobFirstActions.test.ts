import { describe, expect, it } from 'vitest'
import { assign, clock, debrief, isRunning, newDrill, nextOpen, roleOf, secs, start, type Drill } from './cobFirstActions'

const running = (size: 3 | 4 | 5 = 3, saw = 0): Drill => start(newDrill(size, saw), 1000)

describe('COB first-actions drill (#415)', () => {
  it('deals a crew of 3 to 5 with that many roles, the spotter first', () => {
    for (const n of [3, 4, 5] as const) {
      const d = newDrill(n, 0)
      expect(d.crew).toHaveLength(n)
      expect(d.roles).toHaveLength(n)
      expect(d.roles[0].id).toBe('spotter')
    }
  })

  it('ignores naming before the alarm', () => {
    const d = newDrill(3, 0)
    expect(assign(d, 'spotter', 'ash', 5)).toBe(d)
  })

  it('finishes when every role is named, and times each from the alarm', () => {
    let d = running()
    d = assign(d, 'spotter', 'ash', 3000)
    d = assign(d, 'helm', 'bea', 4500)
    expect(isRunning(d)).toBe(true)
    expect(nextOpen(d)).toBe('thrower')
    d = assign(d, 'thrower', 'cal', 7000)
    expect(d.finishedAt).toBe(7000)
    expect(d.held.spotter?.at).toBe(2000)
    expect(d.held.thrower?.at).toBe(6000)
    expect(assign(d, 'helm', 'cal', 9000)).toBe(d)
  })

  it('moves a person who already holds a role, leaving the old role open', () => {
    let d = running()
    d = assign(d, 'spotter', 'ash', 2000)
    d = assign(d, 'helm', 'ash', 3000)
    expect(roleOf(d, 'ash')?.id).toBe('helm')
    expect(d.held.spotter).toBeUndefined()
    expect(nextOpen(d)).toBe('spotter')
  })

  it('formats the clock and seconds', () => {
    expect(clock(0)).toBe('0:00')
    expect(clock(65_400)).toBe('1:05')
    expect(secs(6449)).toBe('6.4')
  })
})

describe('debrief', () => {
  const full = (d: Drill) => {
    for (const [i, r] of d.roles.entries()) d = assign(d, r.id, d.crew[i].id, 5000 + i)
    return d
  }
  it('flags no spotter while other roles were named first, and a spotter who was not the one who saw them go', () => {
    let d = running(3, 2)
    d = assign(d, 'helm', 'bea', 3000)
    d = assign(d, 'thrower', 'cal', 4000)
    d = assign(d, 'spotter', 'ash', 7400)
    const f = debrief(d)
    expect(f[0]).toEqual({ tone: 'slip', text: expect.stringContaining('No spotter for 6.4 s') })
    expect(f.some(x => x.tone === 'slip' && /Cal saw the person go/.test(x.text))).toBe(true)
  })
  it('is all clear when the spotter who saw them go is named first', () => {
    const d = full(running(4, 0))
    const f = debrief(d)
    expect(f.every(x => x.tone === 'ok')).toBe(true)
    expect(f[0].text).toMatch(/Spotter named first/)
  })
  it('flags a spotter who changed', () => {
    let d = running(3, 0)
    d = assign(d, 'spotter', 'bea', 2000)
    d = assign(d, 'spotter', 'ash', 3000)
    d = assign(d, 'helm', 'bea', 3500)
    d = assign(d, 'thrower', 'cal', 4000)
    expect(debrief(d).some(x => x.tone === 'slip' && /changed 1 time\./.test(x.text))).toBe(true)
  })
})
