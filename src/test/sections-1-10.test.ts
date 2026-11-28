import { describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { resolve } from '../quiz/helpers'
import { rowCase, type RowKind } from '../visuals/rightOfWay'
import { norm, tackOf } from '../visuals/sailing'
import { visible } from '../visuals/NavLights'

const IDS = ['parts', 'sailing', 'gear', 'cold', 'hazards', 'distress', 'lights', 'rules', 'regs', 'weather']
const mine = SECTIONS.filter(s => IDS.includes(s.id))

describe('sections 1–10 banks', () => {
  it('covers all ten sections', () => expect(mine.map(s => s.id).sort()).toEqual([...IDS].sort()))

  for (const s of mine) {
    it(`${s.id}: at least 20 items`, () => expect(s.bank.items.length).toBeGreaterThanOrEqual(20))

    it(`${s.id}: every item explains itself and is well formed`, () => {
      for (const item of s.bank.items) {
        // generators are random: sample each several times
        for (let k = 0; k < (typeof item === 'function' ? 25 : 1); k++) {
          const q = resolve(item)
          expect(q.explain?.trim(), `${s.id}: ${q.prompt}`).toBeTruthy()
          if (q.kind === 'mcq' || q.kind === 'multi') {
            expect(new Set(q.options).size, `duplicate options: ${q.prompt}`).toBe(q.options.length)
          }
          if (q.kind === 'mcq') expect(q.options[q.answer]).toBeDefined()
          if (q.kind === 'multi') expect(q.answers.length).toBeGreaterThan(0)
          if (q.kind === 'match') expect(new Set(q.pairs.map(p => p[1])).size).toBe(q.pairs.length)
        }
      }
    })
  }
})

/** Relative bearing (deg clockwise from the bow) of boat `to` as seen from boat `from`. SVG y grows downwards. */
const relBearing = (from: { x: number; y: number; heading: number }, to: { x: number; y: number }) =>
  norm((Math.atan2(to.x - from.x, -(to.y - from.y)) * 180) / Math.PI - from.heading)

describe('right-of-way generator', () => {
  const kinds: RowKind[] = ['opposite', 'same', 'overtaking', 'headon', 'crossing', 'powersail']
  for (const kind of kinds) {
    it(`${kind}: the answer follows from the geometry`, () => {
      for (let i = 0; i < 400; i++) {
        const c = rowCase(kind)
        const [a, b] = c.scenario.boats
        const byLabel = (l: string) => c.scenario.boats.find(x => x.label === l)!
        if (kind === 'headon') {
          expect(c.answer).toBe('both')
          expect(Math.abs(norm(a.heading - b.heading) - 180)).toBeLessThan(1)
          continue
        }
        const giveWay = byLabel(c.answer)
        const standOn = c.scenario.boats.find(x => x !== giveWay)!
        const fromStandOn = relBearing(standOn, giveWay)
        const overtaking = fromStandOn > 112.5 && fromStandOn < 247.5
        if (kind === 'overtaking') {
          expect(overtaking).toBe(true)
          continue
        }
        // no hidden overtaking situation that would change the answer
        expect(overtaking).toBe(false)
        expect(relBearing(giveWay, standOn) > 112.5 && relBearing(giveWay, standOn) < 247.5).toBe(false)
        if (kind === 'opposite') {
          expect(tackOf(giveWay.heading)).toBe('port')
          expect(tackOf(standOn.heading)).toBe('starboard')
        }
        if (kind === 'same') {
          expect(tackOf(a.heading)).toBe(tackOf(b.heading))
          // wind blows from the top of the picture: windward boat is higher up (smaller y)
          expect(giveWay.y).toBeLessThan(standOn.y)
        }
        if (kind === 'crossing') {
          expect(a.type).toBe('power')
          expect(b.type).toBe('power')
          const brg = relBearing(giveWay, standOn)
          expect(brg > 0 && brg < 112.5).toBe(true) // stand-on is on the give-way vessel's starboard side
        }
        if (kind === 'powersail') {
          expect(giveWay.type).toBe('power')
          expect(standOn.type).toBe('sail')
        }
        expect(c.explain).toContain(`Boat ${c.answer}`)
      }
    })
  }
})

describe('light arcs', () => {
  it('sidelights 112.5° each, sternlight 135°, masthead 225°', () => {
    const arc = (id: Parameters<typeof visible>[0]) => {
      let n = 0
      for (let b = 0; b < 360; b += 0.5) if (visible(id, b)) n++
      return n / 2
    }
    // sampled every 0.5° with inclusive ends, so each count is the arc plus one sample
    expect(arc('green')).toBe(113)
    expect(arc('red')).toBe(113)
    expect(arc('stern')).toBe(135.5)
    expect(arc('masthead')).toBe(225.5)
    expect(visible('green', 90) && !visible('red', 90)).toBe(true)
    expect(visible('red', 270) && !visible('green', 270)).toBe(true)
    expect(visible('stern', 180) && !visible('masthead', 180)).toBe(true)
  })
})
