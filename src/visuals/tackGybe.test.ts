import { describe, expect, it } from 'vitest'
import { FRAMES, GYBE, TACK, TARGET, fit, track, windSide } from './tackGybe'
import { twa } from './sailing'
import { gradeText } from '../quiz/grade'

const firstTurn = (f: typeof TACK) => f.findIndex(x => x.heading !== f[0].heading)

describe('tack and gybe step tables', () => {
  it('a tack turns the bow through the wind, never the stern', () => {
    expect(TACK.some(f => twa(f.heading) === 0)).toBe(true)
    expect(Math.sign(TACK[0].heading)).toBe(-Math.sign(TACK[TACK.length - 1].heading))
    expect(TACK.every(f => twa(f.heading) < 90)).toBe(true)
    expect(windSide(TACK[0].heading)).toBe(-windSide(TACK[TACK.length - 1].heading))
  })

  it('a gybe turns the stern through the wind, never the bow', () => {
    expect(GYBE.some(f => twa(f.heading) === 180)).toBe(true)
    expect(GYBE.every(f => twa(f.heading) > 90)).toBe(true)
    expect(windSide(GYBE[0].heading)).toBe(-windSide(GYBE[GYBE.length - 1].heading))
  })

  it('a tack goes close-hauled to close-hauled', () => {
    for (const f of [TACK[0], TACK[TACK.length - 1]]) expect(twa(f.heading)).toBeGreaterThanOrEqual(40)
    for (const f of [TACK[0], TACK[TACK.length - 1]]) expect(twa(f.heading)).toBeLessThan(56)
  })

  it('the gybe centres the boom before any change of course', () => {
    const i = firstTurn(GYBE)
    expect(i).toBeGreaterThan(0)
    const prepare = GYBE.findIndex(f => f.id === 'prepare')
    expect(prepare).toBeLessThan(i)
    for (const f of GYBE.slice(prepare, i + 1)) expect(Math.abs(f.boom)).toBeLessThanOrEqual(5)
    expect(Math.abs(GYBE[0].boom)).toBeGreaterThan(30)
  })

  it('tiller goes to leeward for a tack and to windward (away from the boom) for a gybe', () => {
    const a = TACK.find(f => f.id === 'helmsalee')!
    expect(Math.sign(a.tiller)).toBe(Math.sign(TACK[0].boom))
    expect(Math.sign(a.tiller)).toBe(-windSide(TACK[0].heading))
    const g = GYBE.find(f => f.id === 'gybeho')!
    expect(Math.sign(g.tiller)).toBe(-Math.sign(GYBE[0].boom))
    expect(Math.sign(g.tiller)).toBe(windSide(GYBE[0].heading))
  })

  it('ends within the target range the deck gives', () => {
    for (const mode of ['tack', 'gybe'] as const) {
      const f = FRAMES[mode]
      const turn = Math.abs(f[f.length - 1].heading - f[0].heading)
      const [lo, hi] = TARGET[mode].turn
      expect(turn).toBeGreaterThanOrEqual(lo)
      expect(turn).toBeLessThanOrEqual(hi)
    }
  })

  it('keeps the boom and the loaded jib sheet to leeward when the sails are drawing', () => {
    for (const f of [...TACK, ...GYBE]) {
      const ws = windSide(f.heading)
      if (!f.luff && ws && Math.abs(f.boom) > 5) expect(Math.sign(f.boom), `${f.id} ${f.heading}`).toBe(-ws)
      const loaded = f.winch.port.sheet === 'loaded' ? -1 : f.winch.stbd.sheet === 'loaded' ? 1 : 0
      if (loaded && Math.abs(f.jib) > 5) expect(Math.sign(f.jib), f.id).toBe(loaded)
    }
  })

  it('puts a wrap on the new winch at the prepare call, before the turn', () => {
    for (const f of [TACK, GYBE]) {
      const p = f.find(x => x.id === 'prepare')!
      const idle = p.winch.port.sheet === 'lazy' ? p.winch.port : p.winch.stbd
      expect(idle.wraps).toBeGreaterThanOrEqual(1)
    }
  })

  it('every call can be typed in the drill', () => {
    for (const f of [...TACK, ...GYBE]) for (const c of f.calls) expect(gradeText(c.accept ?? [], c.text), c.text).toBe(true)
    expect(gradeText(TACK[1].calls[0].accept!, 'ready about')).toBe(true)
    expect(gradeText(GYBE[2].calls[0].accept!, 'jibe-ho')).toBe(true)
  })
})

describe('track', () => {
  it('has a position per frame and fits a box', () => {
    const t = track(TACK)
    expect(t.at).toHaveLength(TACK.length)
    const f = fit(t.line, 200, 100, 10)
    for (const p of t.line.map(f)) {
      expect(p.x).toBeGreaterThanOrEqual(9.99)
      expect(p.x).toBeLessThanOrEqual(190.01)
      expect(p.y).toBeGreaterThanOrEqual(9.99)
      expect(p.y).toBeLessThanOrEqual(90.01)
    }
  })

  it('a tack makes ground to windward, a gybe to leeward', () => {
    const t = track(TACK).line
    expect(t[t.length - 1].y).toBeLessThan(0)
    const g = track(GYBE).line
    expect(g[g.length - 1].y).toBeGreaterThan(0)
  })
})
