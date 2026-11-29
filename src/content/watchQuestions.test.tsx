// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SWITCHES, bearingActQ, bearingWatchQ, nightSwitchQ, nightTurnQ, switchAskable, switchWhy, visibleChange } from './watchQuestions'
import { problems } from '../test/validate'
import { resolve } from '../quiz/helpers'
import type { MCQ, Question } from '../quiz/types'
import { WATCH_MOMENTS, bearingTrend, watchFrame, watchLabel, type WatchSpec } from '../visuals/bearingScene'
import { aspectDelta, changes, lampWords, nightLabel } from '../visuals/nightScene'
import { seenFrom } from '../visuals/NavLights'
import { BearingWatch } from '../visuals/BearingWatch'
import { NightWatch } from '../visuals/NightWatch'
import { setMotionPaused } from '../lib/motion'

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
afterEach(() => {
  cleanup()
  setMotionPaused(false)
})

const draws = (g: () => Question, n = 200) => Array.from({ length: n }, () => resolve(g) as MCQ)

describe('bearing geometry', () => {
  it('a steady bearing keeps the same angle while the range closes; a drift moves it the keyed way', () => {
    const steady: WatchSpec = { side: 'starboard', start: 40, drift: 0 }
    const frames = WATCH_MOMENTS.map(u => watchFrame(steady, u))
    for (const f of frames) expect(f.angle).toBeCloseTo(40, 6)
    expect(frames[1].range).toBeLessThan(frames[0].range)
    expect(frames[2].range).toBeLessThan(frames[1].range)
    for (const side of ['starboard', 'port'] as const) {
      const ahead = WATCH_MOMENTS.map(u => watchFrame({ side, start: 45, drift: -8 }, u).angle)
      const aft = WATCH_MOMENTS.map(u => watchFrame({ side, start: 45, drift: 8 }, u).angle)
      expect(ahead).toEqual([45, 41, 37])
      expect(aft).toEqual([45, 49, 53])
    }
  })
  it('the bearing lines of a steady bearing are parallel on the screen, and B stays on its own side of A', () => {
    const f = WATCH_MOMENTS.map(u => watchFrame({ side: 'port', start: 50, drift: 0 }, u))
    const slope = (g: (typeof f)[number]) => Math.atan2(g.other.x - g.you.x, g.other.y - g.you.y)
    expect(slope(f[0])).toBeCloseTo(slope(f[2]), 6)
    for (const g of f) expect(g.other.x).toBeLessThan(g.you.x)
  })
  it('B is crossing, never head-on or overtaking: its heading is well off the reciprocal and abeam of A', () => {
    for (const side of ['starboard', 'port'] as const) {
      for (const start of [36, 47, 58]) {
        const f = watchFrame({ side, start, drift: 0 }, 0.5)
        const off = Math.abs(((f.otherHeading + 180) % 360) - 180) // difference from A's heading, north
        expect(off).toBeGreaterThan(40)
        expect(off).toBeLessThan(160)
      }
    }
  })
  it('the spoken label lists the three bearings and does not give the conclusion away', () => {
    const l = watchLabel({ side: 'starboard', start: 40, drift: 0 })
    expect(l).toContain('40° on your starboard bow, then 40°, then 40°, and closer each time')
    expect(l).not.toMatch(/steady|risk|collision|ahead of|astern/i)
  })
})

describe('Rule 7 items', () => {
  it('are sound and keyed from what the scene shows', () => {
    const trends = new Set<string>()
    for (const q of draws(bearingWatchQ)) {
      expect(problems(q), q.prompt).toEqual([])
      expect(q.visual?.type).toBe('bearing')
      const v = q.visual as Extract<NonNullable<MCQ['visual']>, { type: 'bearing' }>
      const trend = bearingTrend(v)
      trends.add(trend)
      const right = q.options[q.answer]
      expect(right).toMatch(trend === 'steady' ? /steady/ : trend === 'ahead' ? /drawing ahead/ : /drawing aft/)
      expect(q.options.filter(o => /steady/.test(o))).toHaveLength(1)
      expect(q.options).toHaveLength(4)
    }
    expect(trends.size).toBe(3)
  })
  it('about half the draws are steady', () => {
    const n = draws(bearingWatchQ, 600).filter(q => bearingTrend(q.visual as WatchSpec) === 'steady').length
    expect(n / 600).toBeGreaterThan(0.45)
    expect(n / 600).toBeLessThan(0.75)
  })
  it('the two-step item: starboard side gives way and passes astern, port side stands on (Rules 15, 17)', () => {
    const sides = new Set<string>()
    for (const q of draws(bearingActQ)) {
      expect(problems(q), q.prompt).toEqual([])
      const v = q.visual as Extract<NonNullable<MCQ['visual']>, { type: 'bearing' }>
      sides.add(v.side)
      expect(v.drift).toBe(0)
      expect(q.options[q.answer]).toMatch(v.side === 'starboard' ? /^Give way: alter to starboard.*astern/ : /^Stand on: hold your course and speed/)
    }
    expect(sides.size).toBe(2)
  })
})

describe('night watch', () => {
  it('aspect deltas go the short way round', () => {
    expect(aspectDelta(270, 0)).toBe(90)
    expect(aspectDelta(0, 280)).toBe(-80)
    expect(aspectDelta(90, 180)).toBe(90)
  })
  it('turn items: the lamps change, and the keyed direction follows the aspect (up = port, down = starboard)', () => {
    for (const q of draws(nightTurnQ)) {
      expect(problems(q), q.prompt).toEqual([])
      const v = q.visual as Extract<NonNullable<MCQ['visual']>, { type: 'nightwatch' }>
      expect(changes(v.vessel, v.aspect, v.to), JSON.stringify(v)).toBe(true)
      const delta = aspectDelta(v.aspect, v.to.aspect!)
      expect(q.options[q.answer]).toMatch(delta > 0 ? /^Turned to port/ : /^Turned to starboard/)
      expect(q.options.some(o => /engine/.test(o))).toBe(true)
    }
  })
  it('turn items name what is now seen: crossing left to right is the vessel’s green side, right to left its red side', () => {
    for (const q of draws(nightTurnQ)) {
      const v = q.visual as Extract<NonNullable<MCQ['visual']>, { type: 'nightwatch' }>
      const ids = seenFrom(v.vessel, v.to.aspect!).map(l => l.id)
      const right = q.options[q.answer]
      if (/left to your right/.test(right)) expect(ids).toContain('green')
      if (/right to your left/.test(right)) expect(ids).toContain('red')
      if (/away from you/.test(right)) expect(ids).toEqual(['stern'])
      if (/straight at you/.test(right)) expect(ids).toContain('red')
    }
  })
  it('switch items: every wrong answer comes from a different group, so none is also true', () => {
    const seen = new Set<string>()
    for (const q of draws(nightSwitchQ)) {
      expect(problems(q), q.prompt).toEqual([])
      const v = q.visual as Extract<NonNullable<MCQ['visual']>, { type: 'nightwatch' }>
      expect(changes(v.vessel, v.aspect, v.to)).toBe(true)
      expect(q.options).toHaveLength(4)
      const right = q.options[q.answer]
      seen.add(right)
      // only one option can say the engine was started, and it is the right one when the engine was started
      expect(q.options.filter(o => /started its engine/.test(o)).length).toBeLessThanOrEqual(1)
      if (/started its engine/.test(right)) expect(q.options.filter(o => /started its engine/.test(o))).toHaveLength(1)
      if (v.to.vessel === 'power' && v.vessel !== 'power') expect(right).toMatch(/started its engine/)
    }
    expect(seen.size).toBeGreaterThanOrEqual(4)
  })
  it('the spoken label lists the lamps before and after and does not name the manoeuvre', () => {
    expect(lampWords('sail', 0)).toBe('red sidelight and green sidelight')
    expect(nightLabel('sail', 0, { aspect: 90 })).toBe('Before: red sidelight and green sidelight. After: green sidelight.')
    const l = nightLabel('sail', 40, { vessel: 'power' })
    expect(l).toContain('Before: green sidelight.')
    expect(l).toContain('After: green sidelight and white masthead light.')
    expect(l).not.toMatch(/engine|turn|power/i)
  })
})

describe('night switch: what is seen identifies the key', () => {
  it('at every aspect, an askable change looks different from every other switch, and shows its cue', () => {
    let askable = 0
    for (let a = 0; a < 360; a++) {
      for (const s of SWITCHES) {
        if (!switchAskable(s, a)) continue
        askable++
        const k = visibleChange(s, a).key
        for (const o of SWITCHES) if (o !== s) expect(visibleChange(o, a).key, `${s.did} vs ${o.did} at ${a}`).not.toBe(k)
        if (s.group.startsWith('engine')) expect([...visibleChange(s, a).gone, ...visibleChange(s, a).came].some(([id]) => id.startsWith('masthead@'))).toBe(true)
      }
    }
    expect(askable).toBeGreaterThan(300)
  })
  it('from astern an engine start is not asked (the masthead light cannot be seen), and a move up the mast is explained as one', () => {
    for (const s of SWITCHES) if (s.group.startsWith('engine')) expect(switchAskable(s, 180), s.did).toBe(false)
    expect(switchWhy(SWITCHES.find(x => x.to === 'anchor')!, 180)).toBe('From where you are, the white sternlight went out and the all-round white light came on. ' + SWITCHES.find(x => x.to === 'anchor')!.rule)
  })
  it('every draw is askable at its own aspect, and its explanation names only lamps that were seen to change', () => {
    for (const q of draws(nightSwitchQ, 400)) {
      const v = q.visual as Extract<NonNullable<MCQ['visual']>, { type: 'nightwatch' }>
      const s = SWITCHES.find(x => x.from === v.vessel && x.to === v.to.vessel)!
      expect(switchAskable(s, v.aspect), `${s.did} at ${v.aspect}`).toBe(true)
      expect(q.options[q.answer]).toBe(s.did)
      expect(q.explain).toBe(switchWhy(s, v.aspect))
      const c = visibleChange(s, v.aspect)
      for (const [, name] of [...c.gone, ...c.came]) expect(q.explain).toContain(name)
    }
  })
  it('does not claim red went out when red was never in view', () => {
    const s = SWITCHES.find(x => x.to === 'anchor')!
    expect(switchWhy(s, 60)).not.toMatch(/red/)
    expect(switchWhy(s, 60)).toMatch(/green sidelight/)
  })
})

describe('the figures', () => {
  it('under reduced motion the bearing scene is a filmstrip of three stills with the angle on each, and no Replay', () => {
    setMotionPaused(true)
    render(<BearingWatch spec={{ side: 'starboard', start: 40, drift: 8 }} />)
    expect(document.querySelectorAll('.bearing-still')).toHaveLength(3)
    const caps = [...document.querySelectorAll('.bearing-still figcaption')].map(c => c.textContent)
    expect(caps).toEqual(['t = 0 s40° on your starboard bow', 't = 2 s44° on your starboard bow', 't = 4 s48° on your starboard bow'])
    expect(screen.queryByRole('button', { name: /replay/i })).toBeNull()
  })
  it('under reduced motion the night scene is two still panels, Before and After', () => {
    setMotionPaused(true)
    render(<NightWatch vessel="sail" aspect={40} to={{ vessel: 'power' }} />)
    expect([...document.querySelectorAll('.night-panel figcaption')].map(c => c.textContent)).toEqual(['Before', 'After'])
    expect(screen.queryByRole('button', { name: /replay/i })).toBeNull()
  })
  it('with motion allowed, a Replay button and a switch to still frames', async () => {
    setMotionPaused(false)
    render(<BearingWatch spec={{ side: 'port', start: 40, drift: 0 }} />)
    expect(screen.getByRole('button', { name: /replay/i })).toBeTruthy()
    await act(async () => {
      await userEvent.setup().click(screen.getByRole('button', { name: /still frames/i }))
    })
    expect(document.querySelectorAll('.bearing-still')).toHaveLength(3)
  })
})
