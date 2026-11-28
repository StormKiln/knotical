import { describe, expect, it } from 'vitest'
import { DECK4B_CASES, DECK4B_SLIDE13A, rowCase, type RowCase, type RowKind } from './rightOfWay'
import { avoidingAction, closest, crossesAstern, relativeBearing } from './avoid'
import { NO_GO, tackOf, twa } from './sailing'

const byLabel = (c: RowCase, l: string) => c.scenario.boats.find(b => b.label === l)!

describe('course slide cases (Section IV Part B, slides 11–13)', () => {
  it('has the six figures in slide order with the deck’s answers', () => {
    expect(DECK4B_CASES.map(c => [c.id, c.kind, c.answer])).toEqual([
      ['deck4B:s11-headon', 'headon', 'both'],
      ['deck4B:s11-crossing', 'crossing', 'A'],
      ['deck4B:s11-overtaking', 'overtaking', 'A'],
      ['deck4B:s12-powersail', 'powersail', 'B'],
      ['deck4B:s13a', 'opposite', 'A'],
      ['deck4B:s13b', 'same', 'B'],
    ])
    expect(DECK4B_CASES).toContain(DECK4B_SLIDE13A)
    for (const c of DECK4B_CASES) expect(c.scenario.boats.map(b => b.label).sort()).toEqual(['A', 'B'])
  })

  it('slide 13 left: A on port tack, B on starboard tack, both sailing outside the no-go zone', () => {
    expect(tackOf(byLabel(DECK4B_SLIDE13A, 'A').heading)).toBe('port')
    expect(tackOf(byLabel(DECK4B_SLIDE13A, 'B').heading)).toBe('starboard')
    for (const b of DECK4B_SLIDE13A.scenario.boats) expect(twa(b.heading)).toBeGreaterThanOrEqual(NO_GO)
  })

  it('slide 13 right: both on starboard tack, B upwind of A', () => {
    const c = DECK4B_CASES.find(x => x.id === 'deck4B:s13b')!
    const [a, b] = [byLabel(c, 'A'), byLabel(c, 'B')]
    expect(tackOf(a.heading)).toBe('starboard')
    expect(tackOf(b.heading)).toBe('starboard')
    expect(b.y).toBeLessThan(a.y - 40)
    for (const x of [a, b]) expect(twa(x.heading)).toBeGreaterThanOrEqual(NO_GO)
  })

  it('slide 11 middle: B is on A’s starboard bow and A on B’s port bow', () => {
    const c = DECK4B_CASES.find(x => x.id === 'deck4B:s11-crossing')!
    const [a, b] = [byLabel(c, 'A'), byLabel(c, 'B')]
    const ab = relativeBearing(a, b)
    const ba = relativeBearing(b, a)
    expect(ab > 0 && ab < 112.5).toBe(true)
    expect(ba > 247.5 && ba < 360).toBe(true)
  })

  it('slide 11 bottom: A is more than 22.5° abaft B’s beam, on the same course', () => {
    const c = DECK4B_CASES.find(x => x.id === 'deck4B:s11-overtaking')!
    const [a, b] = [byLabel(c, 'A'), byLabel(c, 'B')]
    const r = relativeBearing(b, a)
    expect(r > 112.5 && r < 247.5).toBe(true)
    expect(a.heading).toBe(b.heading)
  })

  it('slide 12 bottom: B is power-driven, A under sail on a sailable heading', () => {
    const c = DECK4B_CASES.find(x => x.id === 'deck4B:s12-powersail')!
    expect(byLabel(c, 'B').type).toBe('power')
    expect(byLabel(c, 'A').type).toBe('sail')
    expect(twa(byLabel(c, 'A').heading)).toBeGreaterThanOrEqual(NO_GO)
  })
})

function checkAvoidance(c: RowCase) {
  const av = avoidingAction(c)
  const [a, b] = c.scenario.boats.map(x => av.tracks[x.label])
  expect(a.length).toBe(b.length)
  // never closer than about a boat length, centre to centre
  expect(closest(a, b).d, `${c.id ?? c.kind} closest approach`).toBeGreaterThan(55)
  // sailboats stay on their tack, out of the no-go zone
  for (const boat of c.scenario.boats) {
    if (boat.type !== 'sail') continue
    for (const p of av.tracks[boat.label]) {
      expect(tackOf(p.heading)).toBe(tackOf(boat.heading))
      expect(twa(p.heading)).toBeGreaterThanOrEqual(NO_GO)
    }
  }
  if (c.answer === 'both') {
    expect(av.movers.sort()).toEqual(['A', 'B'])
    // port to port: at closest approach each has the other on its port side
    const { i } = closest(a, b)
    expect(relativeBearing(a[i], b[i])).toBeGreaterThan(180)
    expect(relativeBearing(b[i], a[i])).toBeGreaterThan(180)
    // both altered to starboard first
    for (const t of [a, b]) expect(((t[10].heading - t[0].heading + 360) % 360) || 360).toBeLessThan(180)
    return
  }
  expect(av.movers).toEqual([c.answer])
  const standOn = c.scenario.boats.find(x => x.label !== c.answer)!
  const s = av.tracks[standOn.label]
  // the stand-on boat holds its course
  for (const p of s) expect(p.heading).toBe(standOn.heading)
  const g = av.tracks[c.answer]
  if (c.kind === 'overtaking') {
    // ends past and clear ahead
    const last = g.length - 1
    const r = relativeBearing(s[last], g[last])
    expect(r < 90 || r > 270, `${c.id ?? c.kind} ends ahead`).toBe(true)
  } else {
    expect(crossesAstern(g, s), `${c.id ?? c.kind} passes astern`).toBe(true)
  }
}

describe('avoiding action (the trainer’s give-way track)', () => {
  it('works for every course slide case', () => {
    for (const c of DECK4B_CASES) checkAvoidance(c)
  })

  it('works for random cases of every kind', () => {
    const kinds: RowKind[] = ['opposite', 'same', 'overtaking', 'headon', 'crossing', 'powersail']
    for (const k of kinds) for (let i = 0; i < 150; i++) checkAvoidance(rowCase(k))
  })

  it('the crossing give-way boat alters to starboard', () => {
    const c = DECK4B_CASES.find(x => x.id === 'deck4B:s11-crossing')!
    const g = avoidingAction(c).tracks.A
    expect(g[12].heading - g[0].heading).toBeGreaterThan(20)
  })
})
