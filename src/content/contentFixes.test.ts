import { describe, expect, it } from 'vitest'
import { SECTIONS, sectionById } from '.'
import { gradeFill } from '../quiz/grade'
import { resolve } from '../quiz/helpers'
import type { Fill, Question } from '../quiz/types'
import { BANDS, pointOfSail } from '../visuals/sailing'
import { GIVE_WAY, LIGHT_CHARACTERS, SAIL_TERMS } from './terms'

const fixed = (id: string) => sectionById(id)!.bank.items.filter((i): i is Question => typeof i !== 'function')
const allText = (q: Question) => JSON.stringify(q)

describe('true/false items (#356, #375)', () => {
  it('no true/false prompt is a question, and every item reads as a statement', () => {
    for (const s of SECTIONS)
      for (const it of s.bank.items) {
        const draws = typeof it === 'function' ? [resolve(it), resolve(it), resolve(it)] : [it]
        for (const q of draws) if (q.kind === 'tf') expect(q.prompt.trim().endsWith('?'), `${s.id}: ${q.prompt}`).toBe(false)
      }
  })

  it('the shoreline and reduce-sail items explain with True / False', () => {
    for (const key of ['deck4B:speedzone', 'deck4B:reef-signs']) {
      const found = SECTIONS.flatMap(s => s.bank.items).filter(i => typeof i === 'function').map(i => (i as () => Question)()).filter(q => q.key === key)
      for (const q of found) expect(q.explain ?? '').toMatch(/^(True|False)\b/)
    }
    let seen = 0
    for (const s of SECTIONS)
      for (const it of s.bank.items) {
        if (typeof it !== 'function') continue
        for (let i = 0; i < 12; i++) {
          const q = it()
          if (q.kind === 'tf' && /shoreline speed rule|signs that it’s time to reduce sail/.test(q.prompt)) {
            seen++
            expect(q.explain ?? '', q.prompt).toMatch(/^(True|False)\b/)
          }
        }
      }
    expect(seen).toBeGreaterThan(0)
  })

  it('hand-written true/false keys are balanced within each section of 8 or more', () => {
    for (const s of SECTIONS) {
      const tf = fixed(s.id).filter(q => q.kind === 'tf')
      if (tf.length < 8) continue
      const share = tf.filter(q => q.kind === 'tf' && q.answer).length / tf.length
      expect(share, `${s.id} ${tf.length} items`).toBeGreaterThanOrEqual(0.35)
      expect(share, `${s.id} ${tf.length} items`).toBeLessThanOrEqual(0.65)
    }
  })

  it('the glossary definitions behind generated true/false items have no stacked negatives (#375)', () => {
    for (const t of ['Underway', 'No way']) {
      const def = SAIL_TERMS.find(e => e[0] === t)![1]
      expect((def.match(/\b(not|no)\b/gi) ?? []).length, def).toBeLessThanOrEqual(1)
    }
  })
})

describe('content correctness (#348, #349, #355, #358, #362, #367, #374)', () => {
  it('flares: a statute mile is not the exemption distance (#348)', () => {
    const q = fixed('gear').find(i => i.prompt.startsWith('Flares aren’t required on a river')) as Fill
    for (const t of ['1 nautical mile', '1 nm', '1.852 km']) expect(gradeFill(q, t), t).toBe(true)
    for (const t of ['1 mile', 'one mile']) expect(gradeFill(q, t), t).toBe(false)
  })

  it('the heat-loss figure offers only the letters drawn on it (#348)', () => {
    const q = fixed('cold').find(i => i.prompt.startsWith('Which lettered area on the figure'))!
    expect(q.kind === 'mcq' && q.options.sort()).toEqual(['Area A', 'Area B', 'Area C'])
    expect(allText(q)).not.toContain('(D)')
  })

  it('the tide-table item no longer claims slack water (#348)', () => {
    const q = fixed('hazards').find(i => i.prompt.startsWith('Which publication gives the times of'))!
    expect(q.prompt).not.toMatch(/slack/)
  })

  it('rewarming figures agree in °C and °F, and no text pairs 40–45 °C with 110–120 °F (#355)', () => {
    for (const s of SECTIONS) for (const it of s.bank.items) if (typeof it !== 'function') expect(allText(it)).not.toContain('110–120 °F')
    const q = fixed('cold').find(i => i.prompt.startsWith('Your Section III slides give a temperature'))!
    expect(q.explain).toContain('104–113 °F')
  })

  it('quick and very quick flash rates are worded one way (#349)', () => {
    const flat = JSON.stringify([LIGHT_CHARACTERS, SECTIONS.flatMap(s => fixed(s.id)).filter(q => /quick/i.test(allText(q)) && /flashes? a minute|a minute/.test(allText(q)))])
    expect(flat).not.toContain('about 120')
    expect(flat).not.toContain('usually 60)')
    expect(flat).toContain('80 to 159')
  })

  it('the Rule 17 card cites 17(c) and limits it to two power-driven vessels crossing (#347)', () => {
    const card = GIVE_WAY.find(e => e[0].startsWith('Stand-on vessel'))![1]
    expect(card).toMatch(/Rule 17\(c\)/)
    expect(card).toMatch(/Rule 17\(a\)\(ii\) in a crossing situation with another power-driven vessel/)
  })

  it('point-of-sail bands are contiguous and 47° is close-hauled (#362)', () => {
    for (let i = 1; i < BANDS.length; i++) expect(BANDS[i].from, BANDS[i].name).toBe(BANDS[i - 1].to)
    expect(pointOfSail(47)).toBe('Close-hauled')
    expect(pointOfSail(49.9)).toBe('Close-hauled')
    expect(pointOfSail(50)).toBe('Close reach')
  })

  it('the warning-time options no longer overlap (#367)', () => {
    const squall = fixed('weather').find(i => i.prompt.startsWith('The wind has died and a line of dark water'))!
    expect(squall.kind === 'mcq' && squall.options[squall.answer]).toBe('A few minutes at most')
    const m = fixed('weather').find(i => i.kind === 'match' && i.prompt.startsWith('Match each hazard to the warning time'))!
    expect(m.kind === 'match' && Object.fromEntries(m.pairs)['Squall line']).toBe('A few minutes')
    const std = fixed('weather').find(i => i.prompt.startsWith('What is the wind limit for the Basic Cruising'))!
    expect(std.kind === 'mcq' && std.options[std.answer]).toBe('Under 15 knots')
  })

  it('the near-verbatim duplicates are gone (#374)', () => {
    const prompts = (id: string) => fixed(id).map(q => q.prompt)
    expect(prompts('seamanship').filter(p => p === 'The backstay breaks. What is your first action?')).toHaveLength(0)
    expect(prompts('parts').filter(p => /^Tap the (toe rail|transom|foredeck) on the diagram\.$/.test(p))).toHaveLength(0)
    expect(prompts('undersail').filter(p => /^(Where do you aim a heaving line\?|Putting on a PFD in the water: put the steps in order\.|Keep hold of \(or stand on\) the bitter end)/.test(p))).toHaveLength(0)
    expect(prompts('anchoring').filter(p => p === 'Your anchor is dragging. What is the first action?')).toHaveLength(1)
  })

  it('spelling and wording consistency (#358)', () => {
    for (const s of SECTIONS) for (const it of s.bank.items) if (typeof it !== 'function') expect(allText(it), s.id).not.toMatch(/aluminium|at least every 2 minutes|\(Select all\)|\b\d{2},000\b/i)
    const q = (() => {
      for (const it of sectionById('weather')!.bank.items)
        if (typeof it === 'function') for (let i = 0; i < 300; i++) { const r = it(); if (/^True wind is 1 /.test(r.prompt)) return r }
    })()
    if (q) expect(q.prompt).toMatch(/^True wind is 1 knot\./)
  })
})
