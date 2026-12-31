import { describe, expect, it } from 'vitest'
import {
  BOX_GAPS_DAYS,
  MAX_ENTRIES,
  applyAnswer,
  dayOf,
  daysToExam,
  dueDay,
  dueItems,
  gapDays,
  isDue,
  mergeHistory,
  nextDueDay,
  parseDay,
  parseEntry,
  parseHistory,
  sectionWeakness,
  weakestSections,
  type History,
  type HistoryEntry,
} from './srs'

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime()
const meta = { sec: 'weather', kind: 'mcq' }

/** Answer right `n` times, each time on the day the item comes due. */
function climb(start: number, n: number, examDate?: string) {
  let e = applyAnswer(undefined, meta, true, start)
  const days = [dayOf(start)]
  for (let i = 1; i < n; i++) {
    const d = dueDay(e, examDate)
    days.push(d)
    e = applyAnswer(e, meta, true, dayToTs(d))
  }
  return { e, days }
}
const dayToTs = (day: number) => {
  const d = new Date(day * 86_400_000)
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12).getTime()
}

describe('Leitner scheduling (default 1, 3, 7, 14, 30 days)', () => {
  it('uses the owner-decided gaps', () => expect([...BOX_GAPS_DAYS]).toEqual([1, 3, 7, 14, 30]))

  it('a first-ever right answer enters at box 2, due in 3 days', () => {
    const now = at(2026, 3, 10)
    const e = applyAnswer(undefined, meta, true, now)
    expect(e).toMatchObject({ box: 2, attempts: 1, correct: 1, lastOk: true })
    expect(dueDay(e)).toBe(dayOf(now) + 3)
  })

  it('climbs the ladder one box per right answer and stops at the top', () => {
    let e = applyAnswer(undefined, meta, true, 1)
    const boxes = [e.box]
    for (let i = 0; i < 7; i++) {
      e = applyAnswer(e, meta, true, 1)
      boxes.push(e.box)
    }
    expect(boxes).toEqual([2, 3, 4, 5, 5, 5, 5, 5])
    expect(gapDays(5, 1)).toBe(30)
  })

  it('walks 3, 7, 14, 30, 30 days between reviews after a first right answer', () => {
    const { days } = climb(at(2026, 3, 1), 6)
    expect(days.slice(1).map((d, i) => d - days[i])).toEqual([3, 7, 14, 30, 30])
  })

  it('a right answer after a miss climbs from box 0 to box 1 (due the next day)', () => {
    const now = at(2026, 3, 10)
    const missed = applyAnswer(undefined, meta, false, now)
    const fixed = applyAnswer(missed, meta, true, now)
    expect(fixed.box).toBe(1)
    expect(dueDay(fixed)).toBe(dayOf(now) + 1)
  })

  it('a miss sends the item back to box 0, due tomorrow, and keeps the counts', () => {
    const now = at(2026, 3, 10)
    let e = applyAnswer(undefined, meta, true, now)
    e = applyAnswer(e, meta, true, now)
    e = applyAnswer(e, meta, false, now)
    expect(e).toMatchObject({ box: 0, attempts: 3, correct: 2, lastOk: false })
    expect(dueDay(e)).toBe(dayOf(now) + 1)
  })

  it('is due from the start of the due day, not 24 hours later', () => {
    const e = applyAnswer(undefined, meta, false, at(2026, 3, 10, 22)) // missed at 10 pm
    expect(isDue(e, at(2026, 3, 10, 23))).toBe(false)
    expect(isDue(e, at(2026, 3, 11, 7))).toBe(true) // 7 am next day
  })

  it('counts calendar days across a DST change', () => {
    expect(dayOf(at(2026, 3, 9, 12)) - dayOf(at(2026, 3, 8, 12))).toBe(1)
    expect(dayOf(at(2026, 11, 2, 0)) - dayOf(at(2026, 11, 1, 23))).toBe(1)
  })

  it('keeps the lesson tag, and takes a newer one', () => {
    let e = applyAnswer(undefined, { ...meta, lesson: 'a' }, true, 1)
    e = applyAnswer(e, meta, true, 2)
    expect(e.lesson).toBe('a')
    e = applyAnswer(e, { ...meta, lesson: 'b' }, true, 3)
    expect(e.lesson).toBe('b')
  })
})

describe('exam date compression: gaps are capped at days-to-exam / 2, at least 1', () => {
  const now = at(2026, 3, 1)
  it('ignores a missing, malformed or past exam date', () => {
    expect(gapDays(5, now, undefined)).toBe(30)
    expect(gapDays(5, now, 'soon')).toBe(30)
    expect(gapDays(5, now, '2026-02-01')).toBe(30)
    expect(daysToExam('2026-02-01', now)).toBeUndefined()
  })
  it('caps each gap at half the days left', () => {
    expect(daysToExam('2026-03-21', now)).toBe(20)
    expect(gapDays(5, now, '2026-03-21')).toBe(10)
    expect(gapDays(4, now, '2026-03-21')).toBe(10)
    expect(gapDays(3, now, '2026-03-21')).toBe(7) // already shorter than the cap
    expect(gapDays(1, now, '2026-03-21')).toBe(1)
  })
  it('never goes below one day, even the day before the exam', () => {
    expect(gapDays(5, now, '2026-03-02')).toBe(1)
    expect(gapDays(5, now, '2026-03-03')).toBe(1)
    expect(gapDays(5, now, '2026-03-04')).toBe(1)
    expect(gapDays(5, now, '2026-03-05')).toBe(2)
  })
  it('schedules nothing after the exam when you review on every due day', () => {
    for (const span of [2, 5, 10, 21, 45, 90]) {
      const exam = formatExam(now, span)
      const { days } = climb(now, 8, exam)
      const examDay = dayOf(now) + span
      // every review scheduled from before the exam day lands on or before it
      days.forEach((d, i) => i > 0 && days[i - 1] < examDay && expect(d, `exam in ${span} days`).toBeLessThanOrEqual(examDay))
    }
  })
  it('compresses an item already on the ladder when the date is entered later', () => {
    const e: HistoryEntry = { ...applyAnswer(undefined, meta, true, now), box: 5 }
    expect(dueDay(e)).toBe(dayOf(now) + 30)
    expect(dueDay(e, '2026-03-11')).toBe(dayOf(now) + 5)
  })
})

function formatExam(from: number, plusDays: number) {
  const d = new Date(from)
  d.setDate(d.getDate() + plusDays)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

describe('dueItems', () => {
  const now = at(2026, 3, 10)
  const mk = (sec: string, box: number, lastOk: boolean, daysAgo: number): HistoryEntry => ({ sec, kind: 'mcq', attempts: 2, correct: 1, box, last: now - daysAgo * 86_400_000, lastOk })
  const h: History = {
    'a:1': mk('a', 3, true, 8), // due (gap 7), 1 day overdue
    'a:2': mk('a', 1, true, 0), // due tomorrow
    'b:1': mk('b', 0, false, 3), // missed, overdue 2
    'b:2': mk('b', 2, true, 5), // due (gap 3), 2 overdue
    'b:3': mk('b', 1, true, 1), // due today
  }
  it('lists what is due, missed first, then lowest box, then most overdue', () => {
    expect(dueItems(h, now).map(d => d.id)).toEqual(['b:1', 'b:3', 'b:2', 'a:1'])
  })
  it('filters by section and reports overdue days', () => {
    const d = dueItems(h, now, undefined, 'a')
    expect(d.map(x => x.id)).toEqual(['a:1'])
    expect(d[0].overdueDays).toBe(1)
  })
  it('reports the next future review', () => {
    expect(nextDueDay(h, now)! - dayOf(now)).toBe(1)
    expect(nextDueDay({}, now)).toBeUndefined()
  })
  it('an exam date can pull reviews forward', () => {
    const far = { ...h, 'c:1': mk('c', 5, true, 5) } // on a 30-day gap, last answered 5 days ago
    expect(dueItems(far, now).map(d => d.id)).not.toContain('c:1')
    expect(dueItems(far, now, '2026-03-12').map(d => d.id)).toContain('c:1')
  })
  it('is deterministic', () => {
    expect(dueItems(h, now)).toEqual(dueItems({ ...h }, now))
  })
})

describe('weakness score', () => {
  const now = at(2026, 3, 10)
  const e = (sec: string, box: number, lastOk = box > 0): HistoryEntry => ({ sec, kind: 'mcq', attempts: 3, correct: lastOk ? 2 : 1, box, last: now, lastOk })
  it('is null until there are enough answers', () => {
    expect(sectionWeakness({ x: e('w', 0), y: e('w', 0) }, 'w', now).score).toBeNull()
    expect(sectionWeakness({}, 'w', now).score).toBeNull()
  })
  it('is 1 for all-missed and falls as boxes rise', () => {
    const miss = sectionWeakness({ a: e('w', 0), b: e('w', 0), c: e('w', 0) }, 'w', now)
    const mid = sectionWeakness({ a: e('w', 2), b: e('w', 2), c: e('w', 2) }, 'w', now)
    const top = sectionWeakness({ a: e('w', 5), b: e('w', 5), c: e('w', 5) }, 'w', now)
    expect(miss.score).toBe(1)
    expect(miss.lapsed).toBe(3)
    expect(mid.score).toBeCloseTo(0.6)
    expect(top.score).toBe(0)
    expect(miss.score! > mid.score! && mid.score! > top.score!).toBe(true)
  })
  it('counts overdue as a little weaker than fresh', () => {
    const old = { ...e('w', 3), last: now - 40 * 86_400_000 }
    const fresh = sectionWeakness({ a: e('w', 3), b: e('w', 3), c: e('w', 3) }, 'w', now).score!
    const stale = sectionWeakness({ a: old, b: old, c: old }, 'w', now).score!
    expect(stale).toBeGreaterThan(fresh)
    expect(stale).toBeLessThanOrEqual(1)
  })
  it('orders sections weakest first and skips ones with no score', () => {
    const h: History = {}
    for (const [sec, box] of [['a', 4], ['b', 0], ['c', 2]] as const) for (let i = 0; i < 3; i++) h[`${sec}:${i}`] = e(sec, box)
    h['z:1'] = e('z', 0)
    expect(weakestSections(h, ['a', 'b', 'c', 'z', 'none'], now).map(w => w.section)).toEqual(['b', 'c', 'a'])
  })
})

describe('parsing untrusted history', () => {
  const good = { sec: 'weather', kind: 'mcq', attempts: 3, correct: 2, box: 2, last: 1_700_000_000_000, lastOk: true }
  it('keeps a valid entry and fixes inconsistent counts', () => {
    expect(parseEntry(good)).toEqual(good)
    expect(parseEntry({ ...good, correct: 9 })?.correct).toBe(3)
    expect(parseEntry({ ...good, box: 99 })?.box).toBe(5)
    expect(parseEntry({ ...good, lastOk: 'yes' })?.lastOk).toBe(false)
  })
  it('rejects entries it cannot use', () => {
    for (const bad of [null, 5, 'x', [], {}, { ...good, sec: '' }, { ...good, kind: 3 }, { ...good, attempts: 0 }, { ...good, attempts: 1.5 }, { ...good, box: -1 }, { ...good, last: 'now' }, { ...good, last: NaN }, { ...good, last: 1e300 }]) {
      expect(parseEntry(bad), JSON.stringify(bad)).toBeUndefined()
    }
  })
  it('drops bad entries but keeps good ones; non-objects give an empty history', () => {
    expect(parseHistory({ a: good, b: { nope: 1 }, c: 7 })).toEqual({ a: good })
    for (const v of [null, undefined, 'x', 3, [], [good]]) expect(parseHistory(v)).toEqual({})
  })
  it('caps the history at the newest entries', () => {
    const big: Record<string, unknown> = {}
    for (let i = 0; i < MAX_ENTRIES + 50; i++) big[`k${i}`] = { ...good, last: 1_000 + i }
    const out = parseHistory(big)
    expect(Object.keys(out)).toHaveLength(MAX_ENTRIES)
    expect(out[`k${MAX_ENTRIES + 49}`]).toBeDefined()
    expect(out.k0).toBeUndefined()
  })
  it('parses and validates dates', () => {
    expect(parseDay('2026-03-10')).toBe(dayOf(at(2026, 3, 10)))
    for (const bad of ['2026-02-30', '2026-13-01', '26-1-1', '', null, 5]) expect(parseDay(bad)).toBeUndefined()
  })
})

describe('mergeHistory', () => {
  const e = (attempts: number, last: number): HistoryEntry => ({ sec: 's', kind: 'mcq', attempts, correct: attempts, box: 1, last, lastOk: true })
  it('the later answer sets the schedule, whichever side has more attempts', () => {
    const laptop: HistoryEntry = { ...e(6, 5), box: 4 }
    const phone: HistoryEntry = { ...e(2, 9), correct: 1, box: 0, lastOk: false }
    const want = { ...phone, attempts: 6, correct: 6 }
    expect(mergeHistory({ q: laptop }, { q: phone }).q).toEqual(want)
    expect(mergeHistory({ q: phone }, { q: laptop }).q).toEqual(want)
  })
  it('keeps every question, the higher attempt count and the newer time', () => {
    const m = mergeHistory({ a: e(2, 5), b: e(1, 9), c: e(3, 1) }, { a: e(4, 1), b: e(1, 3), d: e(1, 1) })
    expect(m.a.attempts).toBe(4)
    expect(m.b.last).toBe(9)
    expect(Object.keys(m).sort()).toEqual(['a', 'b', 'c', 'd'])
  })
})
