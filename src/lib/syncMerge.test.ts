import { describe, expect, it } from 'vitest'
import type { Progress } from './progress'
import type { HistoryEntry } from './srs'
import { mergeJoining, mergeSynced, shared } from './syncMerge'

const e = (last: number, attempts = 1): HistoryEntry => ({ sec: 'parts', kind: 'mcq', attempts, correct: 1, box: 2, last, lastOk: true })
const p = (x: Partial<Progress> = {}): Progress => ({ best: {}, attempts: {}, visited: {}, checks: {}, history: {}, ...x })

const a = p({ best: { parts: 80, knots: 40 }, history: { q: e(100, 5), r: e(50) }, exams: [{ at: 10, pct: 60 }], examBest: 60, examDate: '2027-05-01', examDateAt: 5, last: 'parts', drill: { best: { quiz: 3 }, answered: { rules: 5 }, right: { rules: 5 }, hideStreaks: true } })
const b = p({ best: { parts: 70, knots: 90 }, history: { q: e(200, 2), s: e(60) }, exams: [{ at: 20, pct: 75 }], examBest: 75, examDate: '2027-06-01', examDateAt: 9, last: 'knots' })

describe('mergeSynced', () => {
  it('gives the same shared result on both devices, and settles', () => {
    const ab = mergeSynced(a, b)
    const ba = mergeSynced(b, a)
    expect(shared(ab)).toBe(shared(ba))
    expect(shared(mergeSynced(ab, ba))).toBe(shared(ab))
    expect(ab.best).toEqual({ parts: 80, knots: 90 })
    expect(ab.examDate).toBe('2027-06-01')
    expect(ab.exams).toHaveLength(2)
  })
  it('settles for tied entries that differ, whichever side merges', () => {
    const x = p({ history: { q: e(100) } })
    const y = p({ history: { q: { ...e(100), lesson: 'z', lastOk: false } } })
    expect(shared(mergeSynced(x, y))).toBe(shared(mergeSynced(y, x)))
  })
  it('leaves the place you were at and the streak chip to each device', () => {
    const ab = mergeSynced(a, b)
    const ba = mergeSynced(b, a)
    expect([ab.last, ab.drill?.hideStreaks]).toEqual(['parts', true])
    expect([ba.last, ba.drill?.hideStreaks]).toEqual(['knots', undefined])
    expect(shared(p({ last: 'x', drill: { best: {}, answered: {}, right: {}, hideStreaks: true } }))).toBe(shared(p()))
  })
  it('a cleared exam date stays cleared', () => {
    const cleared = p({ examDateAt: 20 })
    expect(mergeSynced(b, cleared).examDate).toBeUndefined()
    expect(mergeSynced(cleared, b).examDate).toBeUndefined()
  })
  it('a reset reaches the other device, which keeps only what it did after the reset', () => {
    const reset = p({ resetAt: 150 })
    const behind = { ...b, exams: [{ at: 20, pct: 75 }, { at: 170, pct: 66 }] }
    for (const m of [mergeSynced(behind, reset), mergeSynced(reset, behind)]) {
      expect(m.best).toEqual({})
      expect(Object.keys(m.history)).toEqual(['q'])
      expect(m.exams).toEqual([{ at: 170, pct: 66 }])
      expect(m.examBest).toBe(66)
      expect(m.examDate).toBeUndefined()
      expect(m.resetAt).toBe(150)
    }
  })
})

it('mergeJoining discards nothing, even when one side was reset before they met', () => {
  const wasReset = p({ resetAt: 1000, best: { tides: 90 } })
  for (const m of [mergeJoining(wasReset, a), mergeJoining(a, wasReset)]) expect(m.best).toEqual({ parts: 80, knots: 40, tides: 90 })
  expect(mergeJoining(wasReset, a).resetAt).toBeUndefined()
})
