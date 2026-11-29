import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SECTIONS } from '../content'
import { apportion, buildExam, buildQuiz, questionKey, resolve } from './helpers'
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
