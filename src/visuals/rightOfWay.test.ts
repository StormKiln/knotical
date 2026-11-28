import { describe, expect, it } from 'vitest'
import { DECK4B_CASES, DECK4B_SLIDE13A, HELM_CASES, rowCase, type RowCase, type RowKind } from './rightOfWay'
import { bearingChange, bearingSeries } from './bearing'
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

describe('helm cases (course slides 14–16)', () => {
  const helm = (id: string) => HELM_CASES.find(c => c.id === id)!
  const pair = (id: string) => {
    const c = helm(id)
    const you = c.scenario.boats.find(b => b.label === c.scenario.you)!
    const other = c.scenario.boats.find(b => b !== you)!
    return { c, you, other }
  }

  it('every helm case is on a steady bearing with the range closing, the other boat forward of your beam', () => {
    for (const c of HELM_CASES) {
      const [you, other] = [c.scenario.boats.find(b => b.label === c.scenario.you)!, c.scenario.boats.find(b => b.label !== c.scenario.you)!]
      const s = bearingSeries({ ...you, speed: 1 }, { ...other, speed: 1 }, 90, 10)
      for (const x of s) expect(Math.abs(bearingChange(s[0].bearing, x.bearing)), c.id).toBeLessThan(1)
      expect(s[s.length - 1].range).toBeLessThan(s[0].range / 2)
      expect(s[0].relative < 112.5 || s[0].relative > 247.5, c.id).toBe(true)
      for (const b of c.scenario.boats) expect(twa(b.heading)).toBeGreaterThanOrEqual(NO_GO)
    }
  })

  it('slide 14: same tack, you to windward: give way', () => {
    const { c, you, other } = pair('deck4B:helm-windward')
    expect(tackOf(you.heading)).toBe(tackOf(other.heading))
    expect(you.y).toBeLessThan(other.y - 40)
    expect(c.answer).toBe('give way')
  })

  it('slide 15: you on starboard tack, the other on port tack: stand on', () => {
    const { c, you, other } = pair('deck4B:helm-starboard')
    expect(tackOf(you.heading)).toBe('starboard')
    expect(tackOf(other.heading)).toBe('port')
    expect(c.answer).toBe('stand on')
  })

  it('slide 16: you on port tack, the other to windward with its tack hidden: keep clear (Rule 12(a)(iii))', () => {
    const { c, you, other } = pair('deck4B:helm-unsure')
    expect(tackOf(you.heading)).toBe('port')
    expect(other.y).toBeLessThan(you.y - 40)
    expect(c.scenario.unsure).toBe(other.label)
    expect(c.answer).toBe('give way')
  })
})
