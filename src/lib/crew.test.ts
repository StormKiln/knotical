import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SECTION_META } from '../content/meta'
import { MAX_SUMMARY_PARAM, NAME_MAX, cleanName, crewUrl, crewWeakest, decodeSummary, decodeTransfer, encodeSummary, encodeTransfer, mergeProgress, readinessOf, summarize, type CrewSummary } from './crew'
import { EXAM_LOG_MAX, type Progress } from './progress'

const ids = SECTION_META.map(s => s.id)
const full = (): Progress => ({
  best: Object.fromEntries(ids.map((id, i) => [id, (i * 5) % 101])),
  attempts: { parts: 3 },
  visited: { parts: true },
  checks: { 'parts/explore': 80 },
  history: { 'parts:mcq:a': { sec: 'parts', kind: 'mcq', box: 3, last: Date.UTC(2026, 2, 1), attempts: 4, correct: 3, lastOk: true } },
  examBest: 72,
  examDate: '2027-05-01',
  last: 'parts',
})

describe('crew link (summary)', () => {
  const s: CrewSummary = { name: 'Sam Ö', best: { parts: 80, knots: 55, tides: 0 }, mock: 71, ready: 42, day: '2026-11-28' }

  it('round-trips the summary', () => {
    const r = decodeSummary(encodeSummary(s))
    expect(r).toEqual({ ok: true, value: s })
  })
  it('round-trips with no name, no mock and nothing attempted', () => {
    const empty: CrewSummary = { name: '', best: {}, ready: 0, day: '2026-01-02' }
    expect(decodeSummary(encodeSummary(empty))).toEqual({ ok: true, value: empty })
  })
  it('rounds and clamps what it is given', () => {
    const r = decodeSummary(encodeSummary({ ...s, best: { parts: 79.6, knots: 140 }, ready: -3 }))
    expect(r.ok && r.value.best).toEqual({ parts: 80, knots: 100 })
    expect(r.ok && r.value.ready).toBe(0)
  })
  it('stays phone-scannable, even with the longest name', () => {
    const everything: CrewSummary = { name: '😀'.repeat(NAME_MAX + 10), best: Object.fromEntries(ids.map(id => [id, 100])), mock: 100, ready: 100, day: '2026-11-28' }
    const param = encodeSummary(everything)
    expect(param.length).toBeLessThanOrEqual(MAX_SUMMARY_PARAM)
    expect(crewUrl('p', param, 'https://stormkiln.github.io/knotical/').length).toBeLessThan(300)
    expect(decodeSummary(param).ok).toBe(true)
  })
  it('a typical link is short', () => {
    expect(crewUrl('p', encodeSummary(s), 'https://stormkiln.github.io/knotical/').length).toBeLessThan(160)
  })
  it('rejects empty, garbage, truncated, tampered and oversize input with a friendly error', () => {
    const good = encodeSummary(s)
    const flip = good.slice(0, 10) + (good[10] === 'A' ? 'B' : 'A') + good.slice(11)
    for (const bad of [null, '', 'not base64!', '$$$', good.slice(0, 20), good.slice(0, -1), flip, good + good, 'A'.repeat(300)]) {
      const r = decodeSummary(bad)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.error).toMatch(/link/i)
    }
  })
  it('refuses a link made for a different set of sections', () => {
    const b = Uint8Array.from(atob(encodeSummary(s).replace(/-/g, '+').replace(/_/g, '/') + '=='), c => c.charCodeAt(0))
    b[2] ^= 0xff
    // fix the checksum so only the section hash is wrong
    let h = 0x811c9dc5
    for (let i = 0; i < b.length - 1; i++) h = Math.imul(h ^ b[i], 0x01000193)
    b[b.length - 1] = (h ^ (h >>> 8) ^ (h >>> 16) ^ (h >>> 24)) & 0xff
    const param = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    const r = decodeSummary(param)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toMatch(/different version/)
  })
  it('summarize keeps only known sections and reports readiness', () => {
    const p = { ...full(), best: { ...full().best, bogus: 90 } }
    const out = summarize(p, '  Sam   ', Date.UTC(2026, 10, 28, 12))
    expect(Object.keys(out.best).sort()).toEqual([...ids].sort())
    expect(out.name).toBe('Sam')
    expect(out.mock).toBe(72)
    expect(out.ready).toBe(readinessOf(p))
  })
})

describe('names', () => {
  it('strips control characters, collapses space and caps length', () => {
    expect(cleanName('  a\u0000\n b ‮')).toBe('a b')
    expect(Array.from(cleanName('x'.repeat(100))).length).toBe(NAME_MAX)
    expect(cleanName(42)).toBe('')
  })
})

describe('move link (full progress)', () => {
  it('round-trips everything, including history', async () => {
    const p = full()
    const r = await decodeTransfer(await encodeTransfer(p))
    expect(r).toEqual({ ok: true, value: expect.objectContaining({ best: p.best, checks: p.checks, examBest: 72, examDate: '2027-05-01', last: 'parts' }) })
    expect(r.ok && Object.keys(r.value.history)).toEqual(['parts:mcq:a'])
  })
  it('rejects corrupt, truncated and foreign data without throwing', async () => {
    const good = await encodeTransfer(full())
    const foreign = btoa('{"best":{}}').replace(/=+$/, '')
    for (const bad of [null, '', '%%%', foreign, good.slice(0, good.length >> 1), good.slice(0, -3) + 'AAA', 'A'.repeat(900_000)]) {
      const r = await decodeTransfer(bad)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.error).toMatch(/link/i)
    }
  })
  it('refuses a decompression bomb', async () => {
    const bomb = new Uint8Array(await new Response(new Blob([JSON.stringify({ k: 'knotical-move', v: 1, p: { pad: 'x'.repeat(5_000_000) } })]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())
    const param = btoa(String.fromCharCode(...bomb)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    expect((await decodeTransfer(param)).ok).toBe(false)
  })
})

describe('merge vs replace', () => {
  const local: Progress = { best: { parts: 90, knots: 40 }, attempts: { parts: 2 }, visited: { parts: true }, checks: { a: 50 }, history: {}, examBest: 60, last: 'knots' }
  const incoming: Progress = { best: { parts: 70, tides: 85 }, attempts: { parts: 5 }, visited: { tides: true }, checks: { a: 90 }, history: {}, examBest: 55, examDate: '2027-01-01' }

  it('mergeProgress keeps the better of each and never lowers a score', () => {
    const m = mergeProgress(local, incoming)
    expect(m.best).toEqual({ parts: 90, knots: 40, tides: 85 })
    expect(m.attempts).toEqual({ parts: 5 })
    expect(m.visited).toEqual({ parts: true, tides: true })
    expect(m.checks).toEqual({ a: 90 })
    expect(m.examBest).toBe(60)
    expect(m.examDate).toBe('2027-01-01')
    expect(m.last).toBe('knots')
  })

  it('mergeProgress keeps both mock exam logs, each attempt once, oldest first', () => {
    const a = { ...local, exams: [{ at: 1, pct: 50 }, { at: 3, pct: 60 }] }
    const b = { ...incoming, exams: [{ at: 2, pct: 55 }, { at: 3, pct: 60 }] }
    expect(mergeProgress(a, b).exams).toEqual([{ at: 1, pct: 50 }, { at: 2, pct: 55 }, { at: 3, pct: 60 }])
    expect(mergeProgress(a, incoming).exams).toEqual(a.exams)
    expect(mergeProgress(local, b).exams).toEqual(b.exams)
    const many = Array.from({ length: EXAM_LOG_MAX }, (_, i) => ({ at: i + 10, pct: 70 }))
    expect(mergeProgress(a, { ...incoming, exams: many }).exams).toEqual(many)
  })
  it('mergeProgress keeps the higher drill counts and this device’s streak-chip choice', () => {
    const a = { ...local, drill: { best: { quiz: 9 }, answered: { rules: 5 }, right: { rules: 4 }, hideStreaks: true } }
    const b = { ...incoming, drill: { best: { quiz: 4, buoys: 6 }, answered: { rules: 8 }, right: { rules: 3 } } }
    const merged = { best: { quiz: 9, buoys: 6 }, answered: { rules: 8 }, right: { rules: 4 } }
    expect(mergeProgress(a, b).drill).toEqual({ ...merged, hideStreaks: true })
    expect(mergeProgress(b, a).drill).toEqual(merged)
    expect(mergeProgress(a, incoming).drill).toEqual(a.drill)
    expect(mergeProgress(local, incoming)).not.toHaveProperty('drill')
  })

  describe('applyTransfer on a real store', () => {
    beforeEach(() => vi.resetModules())
    afterEach(() => vi.unstubAllGlobals())
    async function setup() {
      const mem = new Map<string, string>([['knotical:v1', JSON.stringify({ ...local, history: { 'parts:mcq:x': { sec: 'parts', kind: 'mcq', box: 2, last: Date.UTC(2026, 0, 5), attempts: 1, correct: 1, lastOk: true } } })]])
      vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) })
      vi.resetModules()
      const crew = await import('./crew')
      const progress = await import('./progress')
      const inc: Progress = { ...incoming, history: { 'tides:mcq:y': { sec: 'tides', kind: 'mcq', box: 4, last: Date.UTC(2026, 0, 9), attempts: 3, correct: 3, lastOk: true } } }
      return { crew, progress, inc }
    }
    it('merge keeps both sides, history included', async () => {
      const { crew, progress, inc } = await setup()
      crew.applyTransfer(inc, 'merge')
      const p = progress.getProgress()
      expect(p.best).toEqual({ parts: 90, knots: 40, tides: 85 })
      expect(Object.keys(p.history).sort()).toEqual(['parts:mcq:x', 'tides:mcq:y'])
    })
    it('replace discards what was here', async () => {
      const { crew, progress, inc } = await setup()
      crew.applyTransfer(inc, 'replace')
      const p = progress.getProgress()
      expect(p.best).toEqual({ parts: 70, tides: 85 })
      expect(p.examBest).toBe(55)
      expect(Object.keys(p.history)).toEqual(['tides:mcq:y'])
    })
  })
})

describe('crew weakest section', () => {
  it('picks the lowest average among tried sections (untried count as 0 for a sailor), earliest on ties', () => {
    const all = Object.fromEntries(ids.map(id => [id, 90]))
    expect(crewWeakest([])).toBeUndefined()
    expect(crewWeakest([{ best: { ...all, knots: 20 } }, { best: { ...all, knots: 60, tides: 30 } }])).toEqual({ id: 'knots', avg: 40, tried: 2 })
    // a section nobody has tried is not "weak"
    expect(crewWeakest([{ best: { parts: 50, knots: 80 } }, { best: { parts: 70, knots: 90 } }])).toEqual({ id: 'parts', avg: 60, tried: 2 })
    expect(crewWeakest([{ best: {} }])).toEqual({ id: ids[0], avg: 0, tried: 0 })
  })
})
