import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SECTIONS } from '../content'
import { EXAM_KIND_SHARE, apportion, buildExam, buildQuiz, questionKey, resolve } from './helpers'
import { rankEntry } from './seen'
import { marksOf } from './grade'
import { examWeight } from './examWeights'
import type { BankItem, Question } from './types'
import { seedRandom } from '../test/seed'
import { problems } from '../test/validate'

beforeEach(() => {
  seedRandom()
})
afterEach(() => vi.restoreAllMocks())

/**
 * Defects in question content found by this test. They are listed (not fixed) because content is owned elsewhere:
 * each entry is `${sectionId}|${code}|${prompt}` and is tolerated only while it still occurs, so a fixed item
 * makes the "known failures are still real" test fail and the entry can be deleted.
 */
const KNOWN_FAILURES: string[] = []

// the bank has grown past 1,300 items; 20 draws per generator still exercises every branch we test, inside the CI budget
const REPEATS = 20

let scanned: ReturnType<typeof runScan> | undefined
/** The full scan is slow (every generator × REPEATS); run it once and share it between tests. */
const scan = () => (scanned ??= runScan())

function runScan() {
  const found = new Map<string, number>()
  const kinds = new Set<string>()
  for (const s of SECTIONS) {
    for (const item of s.bank.items) {
      const n = typeof item === 'function' ? REPEATS : 3
      for (let r = 0; r < n; r++) {
        const q = resolve(item)
        kinds.add(q.kind)
        for (const code of problems(q)) {
          const k = `${s.id}|${code}|${q.prompt.split('\n')[0].slice(0, 80)}`
          found.set(k, (found.get(k) ?? 0) + 1)
        }
      }
    }
  }
  return { found, kinds }
}

// The first test to call scan() pays for it; give CI runners room.
describe('every bank item in every section', { timeout: 120_000 }, () => {
  it('covers all 20 sections and every question kind', () => {
    expect(SECTIONS).toHaveLength(20)
    expect(scan().kinds).toEqual(new Set(['mcq', 'tf', 'multi', 'match', 'order', 'fill', 'hotspot', 'label', 'list', 'set']))
  })

  it('is well formed: unique options, one correct MCQ answer, graded correct, no duplicate pairs or steps', () => {
    const { found } = scan()
    const unexpected = [...found.keys()].filter(k => !KNOWN_FAILURES.includes(k))
    expect(unexpected).toEqual([])
  })

  it('has no stale entries in the known-failures list', () => {
    const { found } = scan()
    expect(KNOWN_FAILURES.filter(k => !found.has(k))).toEqual([])
  })
})

describe('shuffling', () => {
  const sample = (n: number) => {
    const counts = new Map<number, number[]>() // option count -> tally per answer position
    for (let r = 0; r < n; r++) {
      for (const s of SECTIONS) {
        for (const item of s.bank.items) {
          const q = resolve(item)
          if (q.kind !== 'mcq') continue
          const t = counts.get(q.options.length) ?? Array(q.options.length).fill(0)
          t[q.answer]++
          counts.set(q.options.length, t)
        }
      }
    }
    return counts
  }

  it('does not favour any answer position for MCQs', () => {
    for (const [size, tally] of sample(8)) {
      const total = tally.reduce((a, b) => a + b, 0)
      if (total < 200) continue
      for (const [pos, c] of tally.entries()) expect(c / total, `${size} options, position ${pos}`).toBeGreaterThan(0.6 / size)
      for (const [pos, c] of tally.entries()) expect(c / total, `${size} options, position ${pos}`).toBeLessThan(1.4 / size)
    }
  })

  it('does not favour any option position for select-all answers', () => {
    const hits = [0, 0, 0, 0, 0]
    let total = 0
    for (let r = 0; r < 200; r++) {
      const q = resolve({ kind: 'multi', prompt: 'p', options: ['a', 'b', 'c', 'd', 'e'], answers: [0, 1] })
      if (q.kind !== 'multi') throw new Error('kind')
      for (const a of q.answers) hits[a]++
      total += q.answers.length
    }
    for (const h of hits) expect(h / total).toBeGreaterThan(0.12)
  })

  it('keeps the answer pointing at the same text after shuffling', () => {
    for (let r = 0; r < 50; r++) {
      const q = resolve({ kind: 'mcq', prompt: 'p', options: ['right', 'x', 'y', 'z'], answer: 0 })
      if (q.kind !== 'mcq') throw new Error('kind')
      expect(q.options[q.answer]).toBe('right')
      const m = resolve({ kind: 'multi', prompt: 'p', options: ['r1', 'r2', 'x', 'y'], answers: [0, 1] })
      if (m.kind !== 'multi') throw new Error('kind')
      expect(m.answers.map(i => m.options[i]).sort()).toEqual(['r1', 'r2'])
    }
  })
})

describe('no state bleed between questions', () => {
  it('never mutates the bank item it resolves', () => {
    const item: BankItem = { kind: 'mcq', prompt: 'p', options: ['right', 'a', 'b', 'c'], answer: 0 }
    const before = JSON.stringify(item)
    for (let r = 0; r < 30; r++) resolve(item)
    expect(JSON.stringify(item)).toBe(before)
  })

  it('returns independent objects each time, so one question cannot alter the next', () => {
    const item: BankItem = { kind: 'multi', prompt: 'p', options: ['a', 'b', 'c'], answers: [0] }
    const a = resolve(item)
    const b = resolve(item)
    expect(a).not.toBe(b)
    if (a.kind === 'multi' && b.kind === 'multi') {
      expect(a.options).not.toBe(b.options)
      a.options.push('zzz')
      expect(b.options).toHaveLength(3)
    }
  })

  it('does not share option arrays between a bank item and the quiz built from it', () => {
    const s = SECTIONS[0]
    const qs = buildQuiz([s.bank], 10)
    for (const q of qs) if (q.kind === 'mcq' || q.kind === 'multi') for (const item of s.bank.items) if (typeof item !== 'function' && (item.kind === 'mcq' || item.kind === 'multi')) expect(q.options).not.toBe(item.options)
  })
})

describe('buildQuiz', () => {
  it('returns ten distinct questions from every section', () => {
    for (const s of SECTIONS) {
      for (let r = 0; r < 25; r++) {
        const qs = buildQuiz([s.bank], 10)
        expect(qs.length, s.id).toBe(Math.min(10, s.bank.items.length))
        const keys = qs.map(questionKey)
        expect(new Set(keys).size, `${s.id}: ${keys.join(' / ')}`).toBe(keys.length)
      }
    }
  })

  it('drops a repeated question and draws a replacement', () => {
    const dupe: BankItem = { kind: 'tf', prompt: 'The same question', answer: true }
    const items: BankItem[] = [dupe, { ...dupe }, () => ({ ...dupe }), { kind: 'tf', prompt: 'Another', answer: false }, { kind: 'tf', prompt: 'Third', answer: true }]
    for (let r = 0; r < 20; r++) {
      const qs = buildQuiz([{ items }], 3)
      expect(new Set(qs.map(questionKey)).size).toBe(qs.length)
      expect(qs).toHaveLength(3)
    }
  })

  it('asks for more than exist without crashing', () => {
    expect(buildQuiz([{ items: [{ kind: 'tf', prompt: 'x', answer: true }] }], 10)).toHaveLength(1)
    expect(buildQuiz([{ items: [] }], 10)).toEqual([])
  })

  // 200 quizzes per section keeps this inside the CI budget (1,000 took ~49 s on GitHub runners)
  it('reaches every lesson of the section: each in at least 95% of 200 quizzes (#276)', { timeout: 120_000 }, () => {
    const QUIZZES = 200
    for (const s of SECTIONS) {
      const hits = new Map(s.lessons.map(l => [l.id, 0]))
      for (let r = 0; r < QUIZZES; r++) for (const id of new Set(buildQuiz([s.bank], 10).map(q => q.lesson!))) hits.set(id, (hits.get(id) ?? 0) + 1)
      for (const [id, n] of hits) expect(n, `${s.id}/${id}`).toBeGreaterThanOrEqual(QUIZZES * 0.95)
    }
  })

  // #344: kinds are spread as lessons are, so a section dominated by one kind is not ten of it
  it('does not let one kind take over a quiz (#344)', { timeout: 120_000 }, () => {
    const QUIZZES = 60
    for (const s of SECTIONS) {
      const kinds = new Set(s.bank.items.map(i => resolve(i).kind))
      if (kinds.size < 4) continue
      let closed8 = 0
      for (let r = 0; r < QUIZZES; r++) {
        const qs = buildQuiz([s.bank], 10)
        const n: Record<string, number> = {}
        for (const q of qs) n[q.kind] = (n[q.kind] ?? 0) + 1
        expect(Math.max(...Object.values(n)), `${s.id}: ${JSON.stringify(n)}`).toBeLessThanOrEqual(7)
        if ((n.mcq ?? 0) + (n.tf ?? 0) >= 8) closed8++
      }
      // was 20-36% of quizzes in the worst sections
      expect(closed8 / QUIZZES, s.id).toBeLessThan(0.12)
    }
  })

  // #364: a generator copied N times is one template, not N questions
  it('asks at most two questions of one generator template (#364)', () => {
    const gen = (n: number): BankItem => () => ({ kind: 'tf', prompt: `You see these lights at night, ${n} of them. Right?`, answer: true })
    const lights = Array.from({ length: 8 }, () => gen(Math.floor(Math.random() * 9)))
    const others: BankItem[] = Array.from({ length: 6 }, (_, i) => ({ kind: 'mcq', prompt: `Other ${i}`, options: ['a', 'b', 'c', 'd'], answer: 0 }))
    for (let r = 0; r < 100; r++) {
      const qs = buildQuiz([{ items: [...lights, ...others] }], 8)
      expect(qs.filter(q => q.gen).length).toBeLessThanOrEqual(2)
      expect(qs).toHaveLength(8)
    }
  })

  it('still fills a quiz from one template when nothing else is left (#364)', () => {
    const items = Array.from({ length: 4 }, (_, i): BankItem => () => ({ kind: 'tf', prompt: `The depth is ${i + 1} m. Safe?`, answer: true }))
    expect(buildQuiz([{ items }], 4)).toHaveLength(4)
  })

  it('no real section quiz holds three of one picture or sum template (#364)', () => {
    for (const s of SECTIONS) {
      for (let r = 0; r < 20; r++) {
        const fam = new Map<string, number>()
        for (const q of buildQuiz([s.bank], 10)) if (q.gen) fam.set(q.kind + q.prompt.replace(/\d+(?:\.\d+)?/g, '#').toLowerCase(), (fam.get(q.kind + q.prompt.replace(/\d+(?:\.\d+)?/g, '#').toLowerCase()) ?? 0) + 1)
        for (const [k, c] of fam) expect(c, `${s.id}: ${k}`).toBeLessThanOrEqual(2)
      }
    }
  })

  // #376
  it('prefers items the student has not seen, then last missed, then the longest ago (#376)', () => {
    const items: BankItem[] = Array.from({ length: 12 }, (_, i) => ({ kind: 'tf', prompt: `Item ${i}`, answer: true }))
    const bank = { items }
    const seenIds = new Set(items.slice(0, 8).map((_, i) => `Item ${i}`))
    const rank = (q: Question) => (seenIds.has(q.prompt) ? 2.5 : 0)
    for (let r = 0; r < 30; r++) {
      const qs = buildQuiz([bank], 4, { rank })
      expect(qs.every(q => !seenIds.has(q.prompt))).toBe(true)
    }
    // with five unseen and a quiz of 8, the three extra come from the seen ones
    const some = new Set(items.slice(0, 5).map((_, i) => `Item ${i}`))
    const qs = buildQuiz([bank], 8, { rank: q => (some.has(q.prompt) ? 2.5 : 0) })
    expect(qs).toHaveLength(8)
    expect(qs.filter(q => !some.has(q.prompt))).toHaveLength(7)
  })

  it('ranks unseen before missed before right, and right answers by age (#376)', () => {
    const now = 1_000_000_000_000
    const day = 86_400_000
    const entry = (ok: boolean, last: number) => ({ sec: 's', kind: 'tf', attempts: 1, correct: ok ? 1 : 0, box: 1, last, lastOk: ok })
    expect(rankEntry(undefined, now)).toBe(0)
    expect(rankEntry(entry(false, now), now)).toBe(1)
    expect(rankEntry(entry(true, now - 30 * day), now)).toBeLessThan(rankEntry(entry(true, now - day), now))
    expect(rankEntry(entry(true, now), now)).toBeGreaterThan(1)
    expect(rankEntry(entry(true, now), now)).toBeLessThanOrEqual(3)
  })

  it('draws without any history (no rank) as before: distinct, lesson-spread (#376)', () => {
    for (let r = 0; r < 10; r++) expect(new Set(buildQuiz([SECTIONS[0].bank], 10).map(questionKey)).size).toBe(10)
  })

  it('tags each question with the bank it came from', () => {
    for (const s of SECTIONS) for (const q of buildQuiz([s.bank], 5)) expect(q.source).toBe(s.bank)
  })
})

describe('apportion', () => {
  it('splits by weight, largest remainder first, and sums to n', () => {
    expect(apportion([1, 1], 6)).toEqual([3, 3])
    expect(apportion([3, 1], 8)).toEqual([6, 2])
    for (const n of [5, 13, 40]) expect(apportion([7, 2, 2, 5, 4], n).reduce((a, b) => a + b, 0)).toBe(n)
  })

  it('gives every weighted bank at least one when there are enough to go round', () => {
    expect(apportion([20, 1, 1], 3)).toEqual([1, 1, 1])
    expect(apportion([0, 1], 2)).toEqual([0, 2])
  })
})

describe('buildExam', () => {
  const banks = SECTIONS.map(s => s.bank)
  const spread = (qs: Question[]) => {
    const counts = new Map(banks.map(b => [b, 0]))
    for (const q of qs) counts.set(q.source!, (counts.get(q.source!) ?? 0) + 1)
    return [...counts.values()]
  }

  // #276: a section's share follows how many lessons it has, not an equal share per section
  const lessons = SECTIONS.map(s => s.lessons.length)
  const totalLessons = lessons.reduce((x, y) => x + y, 0)
  it.each([20, 40, 60, 25, 33])('draws %i distinct questions, each section within one of its lesson-weighted share', n => {
    for (let r = 0; r < 20; r++) {
      const qs = buildExam(banks, n)
      expect(qs).toHaveLength(n)
      expect(new Set(qs.map(questionKey)).size).toBe(n)
      spread(qs).forEach((c, i) => {
        expect(Math.abs(c - (n * lessons[i]) / totalLessons), `${SECTIONS[i].id}: ${c}`).toBeLessThanOrEqual(1)
        expect(c, SECTIONS[i].id).toBeGreaterThanOrEqual(1)
      })
    }
  })

  it('follows explicit section weights when given, and the lesson count when not (#338)', () => {
    expect(examWeight('rules', 3)).toBe(3)
    const weights = SECTIONS.map((_, i) => (i === 0 ? 10 : 1))
    const total = weights.reduce((x, y) => x + y, 0)
    for (let r = 0; r < 5; r++) {
      const qs = buildExam(banks, 40, weights)
      expect(qs).toHaveLength(40)
      spread(qs).forEach((c, i) => expect(Math.abs(c - (40 * weights[i]) / total), SECTIONS[i].id).toBeLessThanOrEqual(1.5))
    }
  })

  // #339: the paper asks to name, list, order and match more than the bank's mcq-heavy mix does
  it('leans towards name/list/order/match and away from mcq/tf (#339)', () => {
    const EXAMS = 30
    for (const n of [20, 40, 60]) {
      const tally: Record<string, number> = {}
      for (let r = 0; r < EXAMS; r++) for (const q of buildExam(banks, n)) tally[q.kind] = (tally[q.kind] ?? 0) + 1
      const share = (...k: string[]) => k.reduce((a, x) => a + (tally[x] ?? 0), 0) / (EXAMS * n)
      expect(share('mcq', 'tf'), `${n}: ${JSON.stringify(tally)}`).toBeLessThan(0.4) // was 56%
      expect(share('list', 'order', 'match'), `${n}`).toBeGreaterThan(0.25) // was 11%
      expect(share('fill', 'list', 'order', 'match', 'multi', 'label'), `${n}`).toBeGreaterThan(0.6)
    }
    expect(Object.values(EXAM_KIND_SHARE).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5)
  })

  it('keeps the total marks equal to the other questions plus a mark a pin for the label', { timeout: 60_000 }, () => {
    for (let r = 0; r < 10; r++) {
      const qs = buildExam(banks, 40)
      const label = qs.find(q => q.kind === 'label')!
      expect(label.kind === 'label' && label.marks).toBe(label.kind === 'label' && label.pins.length)
      expect(qs.reduce((t, q) => t + marksOf(q), 0)).toBe(39 + (label.kind === 'label' ? label.pins.length : 0))
    }
  })

  it('within a section, spreads its questions over different lessons', () => {
    for (let r = 0; r < 10; r++) {
      const qs = buildExam(banks, 60)
      for (const s of SECTIONS) {
        const mine = qs.filter(q => q.source === s.bank && q.kind !== 'label')
        const tags = mine.map(q => q.lesson)
        expect(new Set(tags).size, `${s.id}: ${tags.join(', ')}`).toBe(Math.min(mine.length, s.lessons.length))
      }
    }
  })

  it('shuffles sections together rather than grouping them', () => {
    const qs = buildExam(banks, 40)
    let adjacent = 0
    for (let i = 1; i < qs.length; i++) if (qs[i].source === qs[i - 1].source) adjacent++
    expect(adjacent).toBeLessThan(10)
  })

  it('tops up from larger banks when a small bank runs out', () => {
    const small = { items: [{ kind: 'tf', prompt: 's1', answer: true } as BankItem] }
    const big = { items: Array.from({ length: 10 }, (_, i): BankItem => ({ kind: 'tf', prompt: `b${i}`, answer: true })) }
    const qs = buildExam([small, big], 6)
    expect(qs).toHaveLength(6)
    expect(qs.filter(q => q.source === small)).toHaveLength(1)
  })
})
