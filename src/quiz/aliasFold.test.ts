import { describe, expect, it } from 'vitest'
import { SECTIONS } from '../content'
import { aliasesOf, gradeText, normalize } from './grade'
import type { Question } from './types'

/**
 * One source of truth for synonyms (#351): a hand-written accept list does not repeat what the shared ALIASES table
 * in grade.ts already accepts ("genny" beside "genoa"), so a spelling added to the table reaches every question.
 * The entries that could go are those another entry already implies, where dropping them changes no grade.
 */
function redundant(accept: readonly string[]): string[] {
  const probes = [...new Set(accept.flatMap(a => [a, ...aliasesOf(a), `${a}s`, `${a}es`]))]
  let cur = [...accept]
  const out: string[] = []
  for (let i = cur.length - 1; i >= 1; i--) {
    const rest = cur.filter((_, j) => j !== i)
    if (!rest.some(a => aliasesOf(a).includes(normalize(cur[i])))) continue
    if (probes.every(p => gradeText(rest, p) === gradeText(cur, p))) {
      out.push(cur[i])
      cur = rest
    }
  }
  return out
}

describe('accept lists lean on the shared alias table (#351)', () => {
  it('no hand-written typed item, list answer or label pin repeats an alias the table already gives', () => {
    for (const s of SECTIONS)
      for (const item of s.bank.items) {
        if (typeof item === 'function') continue
        const q = item as Question
        if (q.kind === 'fill' && q.accept) expect(redundant(q.accept), `${s.id}: ${q.prompt}`).toEqual([])
        if (q.kind === 'list') for (const a of q.answers) expect(redundant(a), `${s.id}: ${q.prompt}`).toEqual([])
        if (q.kind === 'label') for (const p of q.pins) expect(redundant(p.accept), `${s.id}: pin ${p.id}`).toEqual([])
      }
  })
  it('still accepts the spellings that were folded into the table', () => {
    expect(gradeText(['genoa'], 'genny')).toBe(true)
    expect(gradeText(['forestay', 'fore stay'], 'headstay')).toBe(true)
    expect(gradeText(['jiffy reefing'], 'slab reefing')).toBe(true)
    expect(gradeText(['spreaders'], 'crosstrees')).toBe(true)
    expect(gradeText(['tacking', 'coming about'], 'tack')).toBe(true)
    expect(gradeText(['in irons'], 'irons')).toBe(true)
    expect(gradeText(['heading up'], 'head up')).toBe(true)
    expect(gradeText(['close-hauled'], 'beating')).toBe(true)
  })
})
