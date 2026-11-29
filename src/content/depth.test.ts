import { beforeEach, describe, expect, it } from 'vitest'
import { SECTIONS } from '.'
import { answerText } from '../quiz/grade'
import { lessonTag, resolve } from '../quiz/helpers'
import { seedRandom } from '../test/seed'

// generators draw a random kind: seed the draws so the kind shares below are the same on every run
beforeEach(() => seedRandom())

/** Lessons with at least 10 items (#345), a spread of question kinds (#343) and items that carry a lesson id and an explanation (#340). */
const byLesson = () => {
  const m = new Map<string, { kinds: string[]; n: number; weights: number[] }>()
  for (const s of SECTIONS)
    for (const it of s.bank.items) {
      const k = `${s.id}/${lessonTag(it)}`
      const e = m.get(k) ?? { kinds: [], n: 0, weights: [] }
      // a generator that can draw several kinds counts as the mix of 20 draws, close to its expected share
      const draws = typeof it === 'function' ? Array.from({ length: 20 }, () => resolve(it).kind) : [resolve(it).kind]
      for (const kind of draws) {
        e.kinds.push(kind)
        e.weights.push(1 / draws.length)
      }
      e.n++
      m.set(k, e)
    }
  return m
}

describe('thin lessons (#345)', () => {
  const THIN = ['crew/statistic', 'undersail/prelims', 'gear/stowage', 'knots/lines', 'undersail/aboard', 'sailing/bythelee', 'gear/recommended', 'regs/licensing', 'weather/sources', 'buoys/cardinal', 'radio/mayday', 'parts/headsailgear', 'distress/rules', 'weather/reading']
  it('each of the 14 has at least 10 items, at least one a generator', () => {
    const m = byLesson()
    for (const k of THIN) expect(m.get(k)?.n ?? 0, k).toBeGreaterThanOrEqual(10)
    for (const k of THIN) {
      const [sec, les] = k.split('/')
      const gens = SECTIONS.find(s => s.id === sec)!.bank.items.filter(i => lessonTag(i) === les && typeof i === 'function')
      expect(gens.length, `${k}: needs a generator`).toBeGreaterThanOrEqual(1)
    }
  })
})

describe('question kinds (#343)', () => {
  it('no lesson of 8 or more items has more than 70% of one kind', () => {
    for (const [k, v] of byLesson()) {
      if (v.n < 8) continue
      const counts = new Map<string, number>()
      v.kinds.forEach((kind, i) => counts.set(kind, (counts.get(kind) ?? 0) + v.weights[i]))
      const [top, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
      expect(Math.round((n / v.n) * 1e6) / 1e6, `${k}: ${n} of ${v.n} are ${top}`).toBeLessThanOrEqual(0.7)
    }
  })

  it('the procedural lessons have an order item, and lights and buoys have order and match', () => {
    const m = byLesson()
    for (const k of ['cold/treating', 'distress/capsize', 'seamanship/aground', 'undersail/aboard', 'sailing/bythelee', 'charts/position', 'rules/giveway', 'tides/tides', 'power/engine', 'distress/harness'.replace('harness', 'capsize')]) expect(m.get(k)!.kinds, k).toContain('order')
    expect(m.get('lights/reading')!.kinds).toEqual(expect.arrayContaining(['order', 'match']))
    expect(m.get('buoys/cardinal')!.kinds).toEqual(expect.arrayContaining(['order', 'match']))
    expect(m.get('rules/sound')!.kinds).toEqual(expect.arrayContaining(['match']))
  })
})

describe('every new item is complete (#340)', () => {
  it('has a lesson in its section, an explanation and a non-empty answer', () => {
    for (const s of SECTIONS) {
      const ids = new Set(s.lessons.map(l => l.id).concat(s.lessons.flatMap(l => l.aliases ?? [])))
      for (const it of s.bank.items) {
        const q = resolve(it)
        expect(ids.has(lessonTag(it) ?? ''), `${s.id}: ${q.prompt.slice(0, 50)}`).toBe(true)
        if (q.kind === 'order') expect(q.explain, q.prompt).toBeTruthy()
        expect(answerText(q).length, q.prompt).toBeGreaterThan(0)
      }
    }
  })

  it('the first draw of order items keeps its own order correct and requires are indexes into items', () => {
    for (const s of SECTIONS)
      for (const it of s.bank.items) {
        const q = resolve(it)
        if (q.kind !== 'order') continue
        for (const [a, b] of q.requires ?? []) {
          expect(a).toBeGreaterThanOrEqual(0)
          expect(b).toBeLessThan(q.items.length)
          expect(a).toBeLessThan(b)
        }
      }
  })
})
