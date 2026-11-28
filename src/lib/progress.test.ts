import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EXAM_LOG_MAX, parseProgress, recordExam, getProgress } from './progress'

const blank = { best: {}, attempts: {}, visited: {}, checks: {}, history: {} }

describe('parseProgress', () => {
  it('returns empty progress for missing or unparseable data', () => {
    expect(parseProgress(null)).toEqual(blank)
    expect(parseProgress('')).toEqual(blank)
    expect(parseProgress('{not json')).toEqual(blank)
  })
  it('rejects JSON that is not an object', () => {
    for (const raw of ['null', '"abc"', '42', '[1,2,3]', 'true']) expect(parseProgress(raw), raw).toEqual(blank)
  })
  it('fills in fields missing from older saves', () => {
    expect(parseProgress('{"best":{"parts":80}}')).toEqual({ best: { parts: 80 }, attempts: {}, visited: {}, checks: {}, history: {} })
  })
  it('drops values of the wrong type instead of crashing later', () => {
    const p = parseProgress(JSON.stringify({ best: { a: 'x', b: 90, c: null, d: 250, e: -5 }, attempts: { a: 2.5, b: 3, c: -1 }, visited: { a: 'yes', b: true }, last: 7, examBest: 'high' }))
    expect(p).toEqual({ best: { b: 90, d: 100, e: 0 }, attempts: { b: 3 }, visited: { b: true }, checks: {}, history: {} })
  })
  it('replaces a wrongly-typed container', () => {
    expect(parseProgress('{"best":"oops","attempts":[1],"visited":5}')).toEqual(blank)
  })
  it('keeps a valid round trip, including last and examBest', () => {
    const p = { best: { a: 70 }, attempts: { a: 1 }, visited: { a: true }, checks: { 'a/x': 67 }, history: {}, last: 'a', examBest: 55 }
    expect(parseProgress(JSON.stringify(p))).toEqual(p)
  })
})

describe('storage failures', () => {
  beforeEach(() => vi.resetModules())
  afterEach(() => vi.unstubAllGlobals())

  it('loads and saves without throwing when localStorage throws (private mode)', async () => {
    const boom = () => {
      throw new DOMException('denied', 'SecurityError')
    }
    vi.stubGlobal('localStorage', { getItem: boom, setItem: boom })
    const m = await import('./progress')
    expect(() => m.recordScore('parts', 80)).not.toThrow()
    expect(() => m.markVisited('parts')).not.toThrow()
    expect(() => m.recordExam(60)).not.toThrow()
    expect(() => m.resetProgress()).not.toThrow()
  })

  it('keeps progress in memory when saving fails, and keeps the best score', async () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError')
      },
    })
    const m = await import('./progress')
    m.recordScore('parts', 60)
    m.recordScore('parts', 40)
    m.recordScore('parts', 90)
    m.recordExam(70)
    m.recordExam(50)
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })
    m.markVisited('rules') // next successful save carries the in-memory state
    const saved = parseProgressFrom(m, store)
    expect(saved.best.parts).toBe(90)
    expect(saved.attempts.parts).toBe(3)
    expect(saved.examBest).toBe(70)
    expect(saved.visited.rules).toBe(true)
  })

  it('survives corrupt data already in storage', async () => {
    vi.stubGlobal('localStorage', { getItem: () => '{"best": 5, broken', setItem: () => {} })
    const m = await import('./progress')
    expect(() => m.recordScore('parts', 80)).not.toThrow()
  })
})

function parseProgressFrom(m: typeof import('./progress'), store: Map<string, string>) {
  return m.parseProgress(store.get('knotical:v1') ?? null)
}

describe('mock exam log', () => {
  it('parses valid attempts oldest first and drops junk', () => {
    const p = parseProgress(JSON.stringify({ exams: [{ at: 20, pct: 80 }, { at: 10, pct: 250 }, { at: 'x', pct: 5 }, null, { at: 30 }] }))
    expect(p.exams).toEqual([{ at: 10, pct: 100 }, { at: 20, pct: 80 }])
  })
  it('omits the field when there are no attempts', () => {
    expect(parseProgress('{"exams":"oops"}')).toEqual(blank)
  })
  it('recordExam logs each attempt with its date, keeps the best, and caps the log', () => {
    for (let i = 0; i < EXAM_LOG_MAX + 3; i++) recordExam(50 + i, 1000 + i)
    const p = getProgress()
    expect(p.exams).toHaveLength(EXAM_LOG_MAX)
    expect(p.exams![EXAM_LOG_MAX - 1]).toEqual({ at: 1000 + EXAM_LOG_MAX + 2, pct: 50 + EXAM_LOG_MAX + 2 })
    expect(p.examBest).toBe(50 + EXAM_LOG_MAX + 2)
  })
})
