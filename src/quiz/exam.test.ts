import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { buildExam, isHotspotItem, isLabelItem, pickExamLabel } from './helpers'
import { seedRandom } from '../test/seed'

/** Mock exam integration for the Section I material (#104). */
const banks = SECTIONS.map(s => s.bank)
// full exams resolve hundreds of generators each; keep the counts modest for shared CI runners
const EXAMS = 80

let restore: () => void
beforeEach(() => {
  restore = seedRandom(104).mockRestore
})
afterEach(() => restore())

describe('mock exam (#104)', { timeout: 60_000 }, () => {
  it('never asks tap-the-part questions; the written exam has none', () => {
    for (let i = 0; i < 12; i++) expect(buildExam(banks, 60).filter(q => q.kind === 'hotspot')).toEqual([])
  })

  it('gives every label diagram a fair turn', () => {
    const seen = new Map<string, number>()
    const DRAWS = 2000
    for (let i = 0; i < DRAWS; i++) {
      const d = pickExamLabel(banks)?.diagram
      if (d) seen.set(d, (seen.get(d) ?? 0) + 1)
    }
    expect(seen.size).toBeGreaterThanOrEqual(10)
    const fair = DRAWS / seen.size
    // the Section I diagrams and the Section III body are all in the pool, each near its fair share
    for (const d of ['boat', 'deck', 'rig', 'rigfront', 'directions', 'wind', 'points', 'dock', 'symbols', 'sail', 'body', 'sky']) {
      expect(seen.get(d) ?? 0, d).toBeGreaterThan(fair * 0.6)
    }
  })

  it('puts the stand-alone compliance notice (label:notice) in the pool at its fair share (#199)', () => {
    const seen = new Map<string, number>()
    const DRAWS = 2000
    for (let i = 0; i < DRAWS; i++) {
      const d = pickExamLabel(banks)?.diagram
      if (d) seen.set(d, (seen.get(d) ?? 0) + 1)
    }
    expect(seen.get('notice') ?? 0).toBeGreaterThan((DRAWS / seen.size) * 0.6)
  })

  it('puts exactly one label question in a 40-question exam', () => {
    for (let i = 0; i < 8; i++) expect(buildExam(banks, 40).filter(q => q.kind === 'label')).toHaveLength(1)
  })

  it('draws the Part A deck quiz items like any other question', () => {
    let exams = 0
    for (let i = 0; i < EXAMS; i++) if (buildExam(banks, 50).some(q => q.key?.startsWith('deckA:'))) exams++
    // Documented rate: about 7% of 50-question exams (21 of 300 with an earlier seed). The parts bank holds ~200
    // exam-eligible items and an exam draws ~2–3 from it, so the five deck items land at their fair share.
    expect(exams).toBeGreaterThan(0)
  })

  it('puts the lights label in the pool and draws the Part B deck quiz items (#171)', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 2000; i++) seen.add(pickExamLabel(banks)?.diagram ?? '')
    expect(seen.has('lights')).toBe(true)
    let exams = 0
    for (let i = 0; i < EXAMS; i++) if (buildExam(banks, 50).some(q => q.key?.startsWith('deck3B:'))) exams++
    expect(exams).toBeGreaterThan(0)
  })
})

describe('Section IV Part B in the mock exam (#192)', { timeout: 60_000 }, () => {
  it('the deck4B items are exam-eligible and get drawn', () => {
    const rules = SECTIONS.find(s => s.id === 'rules')!
    const items = rules.bank.items.filter(i => typeof i !== 'function' && i.key?.startsWith('deck4B:'))
    expect(items.length).toBeGreaterThanOrEqual(20)
    for (const i of items) expect(isLabelItem(i) || isHotspotItem(i), typeof i === 'function' ? '' : i.key).toBe(false)
    let exams = 0
    for (let i = 0; i < EXAMS; i++) if (buildExam(banks, 50).some(q => q.key?.startsWith('deck4B:'))) exams++
    expect(exams).toBeGreaterThan(0)
  })
})

describe('Section III Part A in the mock exam (#177)', { timeout: 60_000 }, () => {
  const safety = ['cold', 'hazards', 'distress'].map(id => SECTIONS.find(s => s.id === id)!)

  it('every deck3A item is exam-eligible: in a bank, and not a label or tap-the-part item', () => {
    const items = safety.flatMap(s => s.bank.items.filter(i => typeof i !== 'function' && i.key?.startsWith('deck3A:')))
    expect(items.length).toBeGreaterThanOrEqual(30)
    for (const i of items) expect(isLabelItem(i) || isHotspotItem(i), typeof i === 'function' ? '' : i.key).toBe(false)
  })

  it('draws deck3A items into mock exams', () => {
    let exams = 0
    for (let i = 0; i < EXAMS; i++) if (buildExam(banks, 60).some(q => q.key?.startsWith('deck3A:'))) exams++
    expect(exams).toBeGreaterThan(EXAMS / 4)
  })

  it('puts label:body in the exam label pool', () => {
    const seen = new Set<string>()
    for (let i = 0; i < 400; i++) seen.add(pickExamLabel(banks)?.diagram ?? '')
    expect(seen.has('body')).toBe(true)
  })

  it('keeps typed lists a minority of each safety bank, so they don’t swamp its draws', () => {
    for (const s of safety) {
      const qs = s.bank.items.map(i => (typeof i === 'function' ? i() : i))
      expect(qs.filter(q => q.kind === 'list').length / qs.length, s.id).toBeLessThanOrEqual(0.2)
    }
  })
})

describe('Section V in the mock exam (#213)', { timeout: 60_000 }, () => {
  it('keeps typed lists a minority of the weather bank', () => {
    const weather = SECTIONS.find(s => s.id === 'weather')!
    const qs = weather.bank.items.map(i => (typeof i === 'function' ? i() : i))
    expect(qs.filter(q => q.kind === 'list').length / qs.length).toBeLessThanOrEqual(0.2)
  })
})

describe('Section IV Part A in the mock exam (#198)', { timeout: 60_000 }, () => {
  const regs = SECTIONS.find(s => s.id === 'regs')!
  it('the conformity label list is exam-eligible and drawn into mock exams', () => {
    const q = regs.bank.items.find(i => typeof i !== 'function' && i.key === 'deck4a:conformity')
    expect(q).toBeDefined()
    expect(isLabelItem(q!) || isHotspotItem(q!)).toBe(false)
    let exams = 0
    for (let i = 0; i < EXAMS * 2; i++) if (buildExam(banks, 60).some(x => x.key === 'deck4a:conformity')) exams++
    expect(exams).toBeGreaterThan(0)
  })
  it('keeps typed lists a minority of the regs bank', () => {
    const qs = regs.bank.items.map(i => (typeof i === 'function' ? i() : i))
    expect(qs.filter(q => q.kind === 'list').length / qs.length).toBeLessThanOrEqual(0.2)
  })
})

describe('Section IV Part A in the mock exam', { timeout: 60_000 }, () => {
  it('draws deck4a items into mock exams (#196)', () => {
    let exams = 0
    for (let i = 0; i < EXAMS; i++) if (buildExam(banks, 50).some(q => q.key?.startsWith('deck4a:'))) exams++
    expect(exams).toBeGreaterThan(0)
  })
})

describe('Section IV Part B speed items in the mock exam (#197)', { timeout: 60_000 }, () => {
  it('draws deck4B items into mock exams', () => {
    let exams = 0
    for (let i = 0; i < EXAMS; i++) if (buildExam(banks, 60).some(q => q.key?.startsWith('deck4B:'))) exams++
    expect(exams).toBeGreaterThan(0)
  })
})

describe('Section V fog items in the mock exam (#215)', { timeout: 60_000 }, () => {
  it('the deck5 fog and visibility items are exam-eligible and get drawn', () => {
    const items = ['rules', 'weather'].flatMap(id => SECTIONS.find(s => s.id === id)!.bank.items.filter(i => typeof i !== 'function' && (i.key?.startsWith('deck5:') || i.key === 'handout:c9-visibility')))
    expect(items.length).toBeGreaterThanOrEqual(13)
    for (const i of items) expect(isLabelItem(i) || isHotspotItem(i), typeof i === 'function' ? '' : i.key).toBe(false)
    let exams = 0
    for (let i = 0; i < EXAMS; i++) if (buildExam(banks, 60).some(q => q.key?.startsWith('deck5:'))) exams++
    expect(exams).toBeGreaterThan(0)
  })
})
