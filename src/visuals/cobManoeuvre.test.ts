import { describe, expect, it } from 'vitest'
import { BOAT_LENGTH, cobSteps, gradeCall, relBearing, range, simulate, type Sim } from './cobManoeuvre'
import { NO_GO, norm, pointOfSail, tackOf, twa } from './sailing'

const tri = simulate('triangle')
const pow = simulate('power')
const at = (sim: Sim, id: string) => sim.samples[sim.ends[sim.steps.findIndex(s => s.id === id)]]
const during = (sim: Sim, id: string) => {
  const i = sim.steps.findIndex(s => s.id === id)
  return sim.samples.slice(i ? sim.ends[i - 1] : 0, sim.ends[i] + 1)
}
const last = (sim: Sim) => sim.samples[sim.samples.length - 1]
const throwAt = (sim: Sim) => at(sim, sim.steps.find(s => s.heave === 'thrown')!.id)

describe('triangle method geometry (#259, Section VIII slides 9–11)', () => {
  it('never sails in the no-go zone, except while tacking through it', () => {
    tri.steps.forEach((s, i) => {
      if (s.id === 'tack' || s.id === 'secure') return
      const from = i ? tri.ends[i - 1] + 1 : 0
      for (const p of tri.samples.slice(from, tri.ends[i] + 1)) expect(twa(p.h), `${s.id} at ${p.t.toFixed(1)} s`).toBeGreaterThanOrEqual(NO_GO)
    })
  })

  it('tacks through the wind (head to wind at 0°) and never gybes (never dead downwind)', () => {
    const tack = during(tri, 'tack').map(p => p.h)
    expect(Math.max(...tack)).toBeGreaterThan(0)
    expect(Math.min(...tack)).toBeLessThan(0)
    for (const p of tri.samples) expect(twa(p.h), `t ${p.t.toFixed(1)}`).toBeLessThan(170)
    expect(tackOf(norm(at(tri, 'room').h))).toBe('port')
    expect(tackOf(norm(at(tri, 'bearaway').h))).toBe('starboard')
  })

  it('beam reach on the same tack, broad reach on the new tack, close-reach approach', () => {
    expect(tackOf(norm(tri.samples[0].h))).toBe(tackOf(norm(at(tri, 'beam').h)))
    expect(pointOfSail(norm(at(tri, 'beam').h))).toBe('Beam reach')
    expect(pointOfSail(norm(at(tri, 'broad').h))).toBe('Broad reach')
    for (const p of during(tri, 'throw')) expect(pointOfSail(norm(p.h))).toBe('Close reach')
  })

  it('gets downwind of the person before heading up, at roughly a right angle', () => {
    const r = at(tri, 'ready')
    expect(r.y).toBeGreaterThan(r.cy + 10) // y is downwind
    expect(Math.abs(relBearing(r))).toBeGreaterThan(60)
    expect(Math.abs(relBearing(r))).toBeLessThan(110)
  })

  it('arrives almost stopped (under 1 knot), within a boat length, with the person to windward', () => {
    const p = throwAt(tri)
    expect(p.v).toBeLessThan(1)
    expect(range(p)).toBeLessThan(BOAT_LENGTH / 2)
    expect(p.cy).toBeLessThan(p.y) // the person is upwind of the boat
    expect(relBearing(p)).toBeGreaterThan(30) // off the starboard side: windward on starboard tack
    expect(relBearing(p)).toBeLessThan(120)
    expect(tackOf(norm(p.h))).toBe('starboard')
  })
})

describe('under power (#259, slide 12, standard item 19)', () => {
  it('stops in irons first, checks the lines before starting, and the engine is off at the person', () => {
    expect(norm(at(pow, 'irons').h)).toBe(0)
    expect(at(pow, 'irons').v).toBeLessThan(0.5)
    const ids = pow.steps.map(s => s.id)
    expect(ids.indexOf('lines')).toBeLessThan(ids.indexOf('start'))
    expect(pow.steps.slice(0, ids.indexOf('start')).every(s => !s.engine)).toBe(true)
    expect(pow.steps.find(s => s.id === 'neutral')!.engine).toBe('neutral')
    expect(pow.steps[pow.steps.length - 1].engine).toBe('off')
  })

  it('approaches from downwind, slowly, ending almost stopped with the person just off the windward bow', () => {
    for (const p of during(pow, 'neutral')) expect(twa(p.h)).toBeLessThan(NO_GO) // head up into the wind
    const p = throwAt(pow)
    expect(p.cy).toBeLessThan(p.y)
    expect(p.v).toBeLessThan(1)
    expect(range(p)).toBeLessThan(BOAT_LENGTH / 2)
    expect(relBearing(p)).toBeGreaterThan(0)
  })

  it('motors round clear of the person', () => {
    for (const p of during(pow, 'round')) expect(range(p)).toBeGreaterThan(10)
  })
})

describe('both methods', () => {
  it('the person drifts downwind only, and stays within sight', () => {
    for (const sim of [tri, pow]) {
      for (let i = 1; i < sim.samples.length; i++) {
        expect(sim.samples[i].cx).toBe(0)
        expect(sim.samples[i].cy).toBeGreaterThanOrEqual(sim.samples[i - 1].cy)
      }
      expect(Math.max(...sim.samples.map(range))).toBeLessThan(200)
      expect(last(sim).cy).toBeGreaterThan(0)
    }
  })

  it('the triangle keeps the handout’s six calls in order', () => {
    const calls = cobSteps('triangle').flatMap(s => s.calls.map(c => c.text))
    const six = [/Crew overboard/, /Are you OK/, /beam reach/, /Ready about/, /broad reach/, /close reach/]
    let k = -1
    for (const re of six) {
      const j = calls.findIndex(c => re.test(c))
      expect(j, String(re)).toBeGreaterThan(k)
      k = j
    }
  })

  it('every drill call accepts its own wording and the usual alternatives', () => {
    for (const s of [...cobSteps('triangle'), ...cobSteps('power')]) for (const c of s.calls) if (c.accept) expect(gradeCall(c, c.text), c.text).toBe(true)
    const tack = cobSteps('triangle').find(s => s.id === 'tack')!.calls[0]
    for (const t of ['Ready about', 'ready about, helms a lee', 'Ready about. Harden sheets. Helm’s a-lee!']) expect(gradeCall(tack, t), t).toBe(true)
    expect(gradeCall(tack, 'Gybe-ho')).toBe(false)
    const alarm = cobSteps('triangle')[0].calls[0]
    for (const t of ['man overboard!', 'Crew overboard']) expect(gradeCall(alarm, t), t).toBe(true)
  })
})

describe('solving the approach (#293)', () => {
  it('solves each method once and reuses it', () => {
    expect(cobSteps('triangle')).toBe(cobSteps('triangle'))
    expect(cobSteps('power')).toBe(cobSteps('power'))
  })

  it('keeps the solved leg lengths the full dead-reckoning search found', () => {
    const dur = (m: 'triangle' | 'power', id: string) => cobSteps(m).find(s => s.id === id)!.segs.map(g => +g.dur.toFixed(4))
    // the broad reach (29.25 s) is split 60/40 into "broad" and "heaving line ready"
    expect(dur('triangle', 'broad')).toEqual([4, 17.55])
    expect(dur('triangle', 'ready')).toEqual([11.7])
    expect(dur('power', 'round')).toEqual([12, 38.75])
  })
})
