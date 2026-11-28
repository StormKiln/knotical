import { describe, expect, it } from 'vitest'
import { SECTION_META } from '../content/meta'
import { DECAY_DAYS, computeReadiness, decayWindow } from './readiness'
import type { Progress } from './progress'
import type { History, HistoryEntry } from './srs'

const NOW = new Date(2026, 10, 28, 12).getTime()
const DAY = 86_400_000
const ago = (days: number) => NOW - days * DAY
const IDS = SECTION_META.map(s => s.id)

const blank = (): Progress => ({ best: {}, attempts: {}, visited: {}, checks: {}, history: {} })
const allPassed = (): Progress => ({ ...blank(), best: Object.fromEntries(IDS.map(id => [id, 90])) })

/** `n` questions in section `sec`, all in `box`, last answered `days` ago. */
function qs(sec: string, n: number, box: number, days: number, lastOk = true): History {
  const h: History = {}
  for (let k = 0; k < n; k++) {
    const e: HistoryEntry = { sec, kind: 'mcq', attempts: 2, correct: lastOk ? 2 : 0, box, last: ago(days), lastOk }
    h[`${sec}:${k}`] = e
  }
  return h
}
const solid = (days: number, except: string[] = []): History => Object.assign({}, ...IDS.filter(id => !except.includes(id)).map(id => qs(id, 4, 5, days)))
const withHistory = (p: Progress, history: History): Progress => ({ ...p, history })
const exams = (...xs: [number, number][]) => xs.map(([d, pct]) => ({ at: ago(d), pct }))

describe('computeReadiness', () => {
  it('never started: score 0, level new, start at the first buoy', () => {
    const r = computeReadiness(blank(), {}, NOW)
    expect(r.score).toBe(0)
    expect(r.level).toBe('new')
    expect(r.recommendation).toMatchObject({ kind: 'start', sectionId: IDS[0], to: `/s/${IDS[0]}` })
  })

  it('shows its four components with weights that sum to one', () => {
    const r = computeReadiness(allPassed(), solid(1), NOW)
    expect(r.components.map(c => c.id)).toEqual(['coverage', 'recall', 'mock', 'freshness'])
    expect(r.components.reduce((s, c) => s + c.weight, 0)).toBeCloseTo(1)
    for (const c of r.components) expect(c.detail.length).toBeGreaterThan(0)
  })

  it('all passed but stale: points at a review, the score has faded, and it is not ready', () => {
    const p = withHistory({ ...allPassed(), exams: exams([40, 92], [41, 90]) }, solid(40))
    const r = computeReadiness(p, p.history, NOW)
    expect(r.level).not.toBe('ready')
    expect(r.mockGate).toBe(false)
    expect(r.blocker).toMatch(/more than 28 days old/)
    expect(r.components.find(c => c.id === 'freshness')!.value).toBe(0)
    expect(r.recommendation.kind).toBe('review')
    expect(r.recommendation.to).toBe('/review')
    expect(r.recommendation.reason).toMatch(/40 days/)
  })

  it('one weak section: strengthen that section', () => {
    const history = { ...solid(1, ['tides']), ...qs('tides', 5, 0, 1, false) }
    const p = withHistory(allPassed(), history)
    const r = computeReadiness(p, history, NOW)
    expect(r.recommendation).toMatchObject({ kind: 'weak', sectionId: 'tides', to: '/s/tides' })
    expect(r.recommendation.reason).toMatch(/5 questions/)
  })

  it('latest mock failed: drill the weakest section, even when reviews are due', () => {
    const history = { ...solid(20, ['radio']), ...qs('radio', 4, 1, 2, false) }
    const p = withHistory({ ...allPassed(), exams: exams([30, 80], [2, 55]) }, history)
    const r = computeReadiness(p, history, NOW)
    expect(r.recommendation).toMatchObject({ kind: 'drill', sectionId: 'radio', to: '/s/radio/quiz' })
    expect(r.recommendation.reason).toMatch(/55%/)
    expect(r.mockGate).toBe(false)
  })

  it('mock failed with no history: drills the unpassed section with the lowest score', () => {
    const p: Progress = { ...blank(), best: { parts: 90, sailing: 40, gear: 65 }, exams: exams([1, 50]) }
    expect(computeReadiness(p, {}, NOW).recommendation).toMatchObject({ kind: 'drill', sectionId: 'sailing' })
  })

  it('reviews due (nothing weak, all passed): review, aimed at the section with most due', () => {
    const history = { ...solid(1, ['knots', 'power']), ...qs('knots', 3, 4, 15), ...qs('power', 1, 4, 15) }
    const p = withHistory(allPassed(), history)
    const r = computeReadiness(p, history, NOW)
    expect(r.recommendation).toMatchObject({ kind: 'review', sectionId: 'knots', to: '/review' })
    expect(r.recommendation.title).toBe('Review 4 questions')
  })

  it('some sections unpassed and nothing due: continue with the first unpassed one', () => {
    const p: Progress = { ...blank(), best: { parts: 90, sailing: 90 }, visited: { gear: true } }
    expect(computeReadiness(p, {}, NOW).recommendation).toMatchObject({ kind: 'continue', sectionId: 'gear', to: '/s/gear/quiz' })
  })

  it('everything passed and fresh but no mock exams: take a mock exam, the harbour', () => {
    const p = withHistory(allPassed(), solid(1))
    const r = computeReadiness(p, p.history, NOW)
    expect(r.recommendation).toMatchObject({ kind: 'mock', to: '/exam' })
    expect(r.recommendation.sectionId).toBeUndefined()
    expect(r.blocker).toMatch(/two mock exams/)
    expect(r.level).not.toBe('ready')
  })

  it('never Ready without two recent mocks at 70%+, however high the score', () => {
    const base = withHistory(allPassed(), solid(0))
    for (const ex of [exams([1, 100]), exams([5, 100], [3, 69]), exams([3, 69], [1, 100]), exams([5, 100], [2, 100]).map(x => ({ ...x, at: x.at - 40 * DAY }))]) {
      const r = computeReadiness({ ...base, exams: ex }, base.history, NOW)
      expect(r.level, JSON.stringify(ex)).not.toBe('ready')
      expect(r.blocker).toBeTruthy()
    }
  })

  it('is Ready with two recent mocks at 70%+ and a high score; recommends upkeep', () => {
    const p = withHistory({ ...allPassed(), exams: exams([6, 82], [1, 88]) }, solid(0))
    const r = computeReadiness(p, p.history, NOW)
    expect(r.level).toBe('ready')
    expect(r.score).toBeGreaterThanOrEqual(75)
    expect(r.blocker).toBeUndefined()
    expect(r.recommendation.kind).toBe('maintain')
  })

  it('only the two latest mocks count: an old failure does not block', () => {
    const p = withHistory({ ...allPassed(), exams: exams([20, 40], [6, 82], [1, 88]) }, solid(0))
    expect(computeReadiness(p, p.history, NOW).mockGate).toBe(true)
  })

  it('is deterministic for a given state', () => {
    const p = withHistory({ ...allPassed(), exams: exams([6, 82], [1, 60]) }, { ...solid(3), ...qs('weather', 4, 1, 2, false) })
    expect(computeReadiness(p, p.history, NOW)).toEqual(computeReadiness(structuredClone(p), structuredClone(p.history), NOW))
  })

  it('score stays within 0..100 and rises with better mocks', () => {
    const base = withHistory(allPassed(), solid(0))
    const lo = computeReadiness({ ...base, exams: exams([2, 30], [1, 30]) }, base.history, NOW).score
    const hi = computeReadiness({ ...base, exams: exams([2, 95], [1, 95]) }, base.history, NOW).score
    expect(hi).toBeGreaterThan(lo)
    expect(hi).toBeLessThanOrEqual(100)
    expect(lo).toBeGreaterThanOrEqual(0)
  })

  it('an exam date tightens the decay window (7..21 days)', () => {
    expect(decayWindow(undefined)).toBe(DECAY_DAYS)
    expect(decayWindow(60)).toBe(21)
    expect(decayWindow(10)).toBe(10)
    expect(decayWindow(2)).toBe(7)
    const history = solid(7)
    const loose = computeReadiness(allPassed(), history, NOW)
    const tight = computeReadiness({ ...allPassed(), examDate: '2026-12-05' }, history, NOW)
    expect(tight.daysToExam).toBe(7)
    expect(tight.components.find(c => c.id === 'freshness')!.value).toBeLessThan(loose.components.find(c => c.id === 'freshness')!.value)
  })
})
