import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime()
const OLD_SAVE = { best: { parts: 80, sailing: 55 }, attempts: { parts: 3, sailing: 1 }, visited: { parts: true }, checks: { 'parts/explore': 67 }, last: 'sailing', examBest: 72 }

/** Each test gets a fresh module (the store loads localStorage once) over an in-memory localStorage. */
async function load(saved?: unknown) {
  const mem = new Map<string, string>()
  if (saved !== undefined) mem.set('knotical:v1', typeof saved === 'string' ? saved : JSON.stringify(saved))
  vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) })
  vi.resetModules()
  const progress = await import('./progress')
  const history = await import('./history')
  return { progress, history, mem }
}

beforeEach(() => vi.resetModules())
afterEach(() => vi.unstubAllGlobals())

describe('migration from saves made before the review deck', () => {
  it('loses nothing and starts with an empty history', async () => {
    const { progress } = await load(OLD_SAVE)
    expect(progress.getProgress()).toEqual({ ...OLD_SAVE, history: {} })
  })
  it('keeps old progress when history is later written, and persists both', async () => {
    const { progress, history, mem } = await load(OLD_SAVE)
    history.recordAnswer('parts:mcq:abc', { sec: 'parts', kind: 'mcq' }, true, at(2026, 3, 10))
    const saved = JSON.parse(mem.get('knotical:v1')!)
    expect(saved).toMatchObject(OLD_SAVE)
    expect(saved.history['parts:mcq:abc']).toMatchObject({ sec: 'parts', box: 2 })
    expect(progress.getProgress().best.parts).toBe(80)
  })
  it('quiz scoring does not disturb history, and reset clears everything', async () => {
    const { progress, history } = await load()
    history.recordAnswer('a:tf:1', { sec: 'a', kind: 'tf' }, false)
    history.setExamDate('2099-01-01')
    progress.recordScore('a', 90)
    expect(history.getItemHistory('a:tf:1')?.lastOk).toBe(false)
    progress.resetProgress()
    expect(history.getItemHistory('a:tf:1')).toBeUndefined()
    expect(history.getExamDate()).toBeUndefined()
  })
})

describe('corrupt storage', () => {
  it('falls back to empty for unparseable data', async () => {
    const { history } = await load('{oops')
    expect(history.dueItems()).toEqual([])
  })
  it('drops only the bad history entries', async () => {
    const good = { sec: 'weather', kind: 'mcq', attempts: 1, correct: 1, box: 1, last: at(2026, 3, 1), lastOk: true }
    const { history } = await load({ ...OLD_SAVE, history: { ok: good, bad: { sec: 5 }, worse: null }, examDate: 'next week' })
    expect(history.getItemHistory('ok')).toEqual(good)
    expect(history.getItemHistory('bad')).toBeUndefined()
    expect(history.getExamDate()).toBeUndefined()
  })
  it('a history that is not an object is ignored', async () => {
    const { progress } = await load({ ...OLD_SAVE, history: [1, 2, 3] })
    expect(progress.getProgress().history).toEqual({})
  })
})

describe('the history API', () => {
  it('records answers and exposes per-item history', async () => {
    const { history } = await load()
    const t = at(2026, 3, 10)
    history.recordAnswer('weather:mcq:x', { sec: 'weather', lesson: 'fronts', kind: 'mcq' }, true, t)
    history.recordAnswer('weather:mcq:x', { sec: 'weather', kind: 'mcq' }, false, t + 1000)
    expect(history.getItemHistory('weather:mcq:x')).toEqual({ sec: 'weather', lesson: 'fronts', kind: 'mcq', attempts: 2, correct: 1, box: 0, last: t + 1000, lastOk: false })
  })
  it('lists due items and counts them per section', async () => {
    const { history } = await load()
    const t = at(2026, 3, 10)
    history.recordAnswer('a:mcq:1', { sec: 'a', kind: 'mcq' }, false, t)
    history.recordAnswer('a:mcq:2', { sec: 'a', kind: 'mcq' }, true, t)
    history.recordAnswer('b:mcq:1', { sec: 'b', kind: 'mcq' }, true, t - 5 * 86_400_000)
    const now = at(2026, 3, 11, 8)
    expect(history.dueItems({ now }).map(d => d.id)).toEqual(['a:mcq:1', 'b:mcq:1']) // a:mcq:2 was right first time, so it waits 3 days
    expect(history.dueCount('a', now)).toBe(1)
    expect(history.dueCount(undefined, at(2026, 3, 10, 20))).toBe(1)
    expect(history.dueItems({ now, limit: 1 })).toHaveLength(1)
  })
  it('an exam date shortens waits, and can be cleared or rejected', async () => {
    const { history } = await load()
    const t = at(2026, 3, 1)
    history.recordAnswer('a:mcq:1', { sec: 'a', kind: 'mcq' }, true, t)
    for (let i = 0; i < 4; i++) history.recordAnswer('a:mcq:1', { sec: 'a', kind: 'mcq' }, true, t)
    expect(history.getItemHistory('a:mcq:1')?.box).toBe(5)
    const week = at(2026, 3, 8)
    expect(history.dueCount(undefined, week)).toBe(0)
    history.setExamDate('2026-03-11') // 10 days out: gap capped at 5
    expect(history.dueCount(undefined, week)).toBe(1)
    expect(history.daysToExam(week)).toBe(3)
    history.setExamDate('2026-02-30')
    expect(history.getExamDate()).toBeUndefined()
    expect(history.dueCount(undefined, week)).toBe(0)
  })
  it('weakness per section: null with little evidence, high for misses', async () => {
    const { history } = await load()
    const t = at(2026, 3, 10)
    for (let i = 0; i < 4; i++) history.recordAnswer(`weather:mcq:${i}`, { sec: 'weather', kind: 'mcq' }, false, t)
    history.recordAnswer('tides:mcq:0', { sec: 'tides', kind: 'mcq' }, false, t)
    expect(history.sectionWeakness('weather', t).score).toBe(1)
    expect(history.sectionWeakness('tides', t).score).toBeNull()
    expect(history.weakestSections(5, t).map(w => w.section)).toEqual(['weather'])
  })
  it('weakItems puts misses and low boxes first, due or not', async () => {
    const { history } = await load()
    const t = at(2026, 3, 10)
    history.recordAnswer('a:mcq:1', { sec: 'a', kind: 'mcq' }, true, t)
    history.recordAnswer('a:mcq:2', { sec: 'a', kind: 'mcq' }, false, t)
    expect(history.weakItems(5).map(d => d.id)).toEqual(['a:mcq:2', 'a:mcq:1'])
  })
  it('forgets retired items', async () => {
    const { history } = await load()
    history.recordAnswer('a:mcq:1', { sec: 'a', kind: 'mcq' }, true)
    history.forgetItems(['a:mcq:1', 'never-there'])
    expect(history.getItemHistory('a:mcq:1')).toBeUndefined()
  })
  it('survives storage that refuses writes', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new DOMException('full', 'QuotaExceededError') } })
    vi.resetModules()
    const history = await import('./history')
    expect(() => history.recordAnswer('a:mcq:1', { sec: 'a', kind: 'mcq' }, true)).not.toThrow()
    expect(history.getItemHistory('a:mcq:1')?.box).toBe(2)
  })
})

describe('export and import', () => {
  it('round trips through JSON', async () => {
    const a = await load()
    a.history.recordAnswer('a:mcq:1', { sec: 'a', lesson: 'l', kind: 'mcq' }, true, at(2026, 3, 10))
    a.history.setExamDate('2099-05-05')
    const source = a.history.getItemHistory('a:mcq:1')
    const wire = JSON.stringify(a.history.exportHistory())
    const b = await load()
    const parsed = b.history.parseHistoryExport(wire)!
    expect(parsed).toBeDefined()
    b.history.importHistory(parsed, 'replace')
    expect(b.history.getItemHistory('a:mcq:1')).toEqual(source)
    expect(b.history.getExamDate()).toBe('2099-05-05')
  })
  it('rejects malformed export data without throwing', async () => {
    const { history } = await load()
    for (const bad of ['', '{', 'null', '[]', '{"version":2,"history":{}}', '{"history":{}}', 5, null, undefined]) expect(history.parseHistoryExport(bad), String(bad)).toBeUndefined()
    expect(history.parseHistoryExport('{"version":1,"history":{"x":{"sec":1}},"examDate":"zzz"}')).toEqual({ version: 1, history: {} })
  })
  it('merge keeps richer local entries and adds new ones; replace swaps', async () => {
    const { history } = await load()
    const t = at(2026, 3, 10)
    history.recordAnswer('a:mcq:1', { sec: 'a', kind: 'mcq' }, true, t)
    history.recordAnswer('a:mcq:1', { sec: 'a', kind: 'mcq' }, true, t)
    const incoming = history.parseHistoryExport({ version: 1, examDate: '2099-01-01', history: { 'a:mcq:1': { sec: 'a', kind: 'mcq', attempts: 1, correct: 1, box: 1, last: t, lastOk: true }, 'b:tf:2': { sec: 'b', kind: 'tf', attempts: 1, correct: 0, box: 0, last: t, lastOk: false } } })!
    history.importHistory(incoming, 'merge')
    expect(history.getItemHistory('a:mcq:1')?.attempts).toBe(2)
    expect(history.getItemHistory('b:tf:2')).toBeDefined()
    expect(history.getExamDate()).toBe('2099-01-01')
    history.importHistory(incoming, 'replace')
    expect(history.getItemHistory('a:mcq:1')?.attempts).toBe(1)
  })
})
