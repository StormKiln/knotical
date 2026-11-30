import { describe, expect, it } from 'vitest'
import { SECTIONS } from '.'
import { lessonTag, resolve } from '../quiz/helpers'
import { SCENARIOS_SAILING, compassSailQ, gybeTackQ, turnSideQ } from './scenarios-sailing'
import { gradeFill } from '../quiz/grade'
import type { Fill, MCQ } from '../quiz/types'

/** Scenario and why items for Sailing and Under sail (#340, round 2). */
const all = Object.entries(SCENARIOS_SAILING).flatMap(([section, items]) => items.map(item => ({ section, item })))
const lessons = (id: string) => new Set(SECTIONS.find(s => s.id === id)!.lessons.flatMap(l => [l.id, ...(l.aliases ?? [])]))

describe('sailing and under-sail scenario items (#340)', () => {
  it('adds about 45 items across the two sections, each in a real lesson and wired into the bank', () => {
    expect(Object.keys(SCENARIOS_SAILING).sort()).toEqual(['sailing', 'undersail'])
    expect(all.length).toBeGreaterThanOrEqual(40)
    for (const { section, item } of all) {
      expect(lessons(section).has(lessonTag(item) ?? 'none'), `${section}: ${lessonTag(item)}`).toBe(true)
      expect(SECTIONS.find(s => s.id === section)!.bank.items).toContain(item)
    }
  })

  it('never makes the keyed option the longest, has no duplicate options, and cites a source', () => {
    const bad: string[] = []
    for (const { item } of all)
      for (let i = 0; i < (typeof item === 'function' ? 60 : 1); i++) {
        const q = resolve(item)
        if (q.kind === 'mcq') {
          const key = q.options[q.answer]
          if (Math.max(...q.options.map(o => o.length)) <= key.length) bad.push(`longest key: ${q.prompt}`)
          if (new Set(q.options).size !== q.options.length) bad.push(`duplicate option: ${q.prompt}`)
        }
        if (!/\((?:Course slides|Course quiz|Course lesson|Standard|Handout)[^)]*\)/.test(q.explain ?? '')) bad.push(`no citation: ${q.prompt}`)
      }
    expect([...new Set(bad)]).toEqual([])
  })

  it('keeps match answers distinct', () => {
    for (const { item } of all) {
      if (typeof item === 'function') continue
      const q = resolve(item)
      if (q.kind === 'match') expect(new Set(q.pairs.map(p => p[1])).size, q.prompt).toBe(q.pairs.length)
    }
  })

  it('the compass generator keys the point, tack and boom side the wind and heading give', () => {
    const forms = new Set<string>()
    for (let i = 0; i < 300; i++) {
      const q = resolve(compassSailQ) as MCQ
      const m = q.prompt.match(/\((\d{3})°\) and you are steering (\d{3})°\. (.*)$/)!
      const wind = Number(m[1])
      const rel = (wind - Number(m[2]) + 360) % 360
      const starboard = rel < 180
      const angle = rel > 180 ? 360 - rel : rel
      const key = q.options[q.answer]
      if (m[3].startsWith('Which tack')) {
        forms.add('tack')
        expect(key).toBe(starboard ? 'Starboard tack' : 'Port tack')
      } else if (m[3].startsWith('Which side')) {
        forms.add('boom')
        expect(key).toBe(starboard ? 'The port side' : 'The starboard side')
      } else {
        forms.add('point')
        const name = angle < 50 ? 'Close-hauled' : angle < 80 ? 'Close reach' : angle <= 100 ? 'Beam reach' : angle < 160 ? 'Broad reach' : 'Running'
        expect(key).toBe(name)
      }
    }
    expect([...forms].sort()).toEqual(['boom', 'point', 'tack'])
  })

  it('the turn generator keys the side the bow turns', () => {
    for (let i = 0; i < 100; i++) {
      const q = resolve(turnSideQ) as Fill
      const [, tack, action] = q.prompt.match(/on (\w+) tack and want to (head up|bear away)/)!
      const side = action === 'head up' ? tack : tack === 'port' ? 'starboard' : 'port'
      expect(gradeFill(q, side), q.prompt).toBe(true)
      expect(gradeFill(q, side === 'port' ? 'starboard' : 'port'), q.prompt).toBe(false)
    }
  })

  it('the gybe generator keys the tack opposite the new boom side', () => {
    for (let i = 0; i < 60; i++) {
      const q = resolve(gybeTackQ) as MCQ
      const before = q.prompt.match(/boom out to (\w+)/)![1]
      // boom to port means starboard tack; the gybe moves the boom to starboard, which is port tack
      expect(q.options[q.answer]).toBe(before === 'port' ? 'Port tack' : 'Starboard tack')
    }
  })
})
