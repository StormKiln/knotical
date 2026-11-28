import { describe, expect, it } from 'vitest'
import { answerText, gradeFill, gradeMatch, gradeMulti, gradeNumeric, gradeOrder, gradeTf, gradeText, normalize, parseNumber } from './grade'
import { fill, num } from './helpers'
import type { Question } from './types'

describe('text answers', () => {
  const accept = ['Starboard']
  it('ignores case, spacing, punctuation and articles', () => {
    for (const t of ['starboard', '  STARBOARD ', 'Starboard.', 'the starboard', 'a starboard!', 'star-board']) expect(gradeText(accept, t), t).toBe(true)
  })
  it('accepts a plural', () => {
    expect(gradeText(['sheet'], 'sheets')).toBe(true)
    expect(gradeText(['sheets'], 'sheet')).toBe(true)
  })
  it('treats hyphens, apostrophes and curly quotes alike', () => {
    expect(gradeText(['Helm’s a-lee'], "helm's a lee")).toBe(true)
    expect(gradeText(['Pan-Pan'], 'pan pan')).toBe(true)
    expect(gradeText(['Pan-Pan'], 'panpan')).toBe(true)
  })
  it('is strict about wrong and empty answers', () => {
    expect(gradeText(accept, 'port')).toBe(false)
    expect(gradeText(accept, 'starbord')).toBe(false)
    expect(gradeText(accept, 'star')).toBe(false)
    expect(gradeText(accept, '')).toBe(false)
    expect(gradeText(accept, '   ')).toBe(false)
    expect(gradeText(accept, '???')).toBe(false)
    expect(gradeText([], 'anything')).toBe(false)
  })
  it('does not let a trailing double-s collapse into a different word', () => {
    expect(gradeText(['glass'], 'glas')).toBe(false)
    expect(gradeText(['bass'], 'bas')).toBe(false)
  })
  it('accepts any listed alternative', () => {
    expect(gradeFill(fill('?', ['VHF', 'very high frequency']), 'Very High Frequency')).toBe(true)
  })
  it('handles HHMM times typed with a colon', () => {
    expect(gradeText(['1430'], '14:30')).toBe(true)
    expect(gradeText(['1430'], '1430')).toBe(true)
    expect(gradeText(['1430'], '1431')).toBe(false)
  })
  it('folds accented letters instead of stripping them', () => {
    expect(normalize('Sécurité')).toBe('securite')
    expect(normalize('Sécurité')).not.toContain(' ')
    expect(gradeText(['Sécurité'], 'securite')).toBe(true)
    expect(gradeText(['Sécurité'], 'SÉCURITÉ')).toBe(true)
    expect(gradeText(['Sécurité'], 'sécurité')).toBe(true)
  })
  it('normalize is idempotent', () => {
    for (const s of ['The Bow’s edge!', 'A-B  c', '  ']) expect(normalize(normalize(s))).toBe(normalize(s))
  })
})

describe('numeric answers', () => {
  const n = { value: 15, tol: 0.5, unit: 'm' }
  it('accepts values within tolerance, inclusive', () => {
    for (const t of ['15', '15.0', '14.5', '15.5', ' 15 m ', '15 metres']) expect(gradeNumeric(n, t), t).toBe(true)
  })
  it('rejects values outside tolerance', () => {
    for (const t of ['14.4', '15.6', '150', '1.5', '0']) expect(gradeNumeric(n, t), t).toBe(false)
  })
  it('rejects text with no number', () => {
    for (const t of ['', 'fifteen', '-', '.', 'm']) expect(gradeNumeric(n, t), t).toBe(false)
  })
  it('parses thousands separators, decimal commas, unicode minus and fractions', () => {
    expect(parseNumber('1,000')).toBe(1000)
    expect(parseNumber('2,5')).toBe(2.5)
    expect(parseNumber('−3')).toBe(-3)
    expect(parseNumber('1/2')).toBe(0.5)
    expect(parseNumber('.5')).toBe(0.5)
    expect(parseNumber('6 knots')).toBe(6)
  })
  it('is exact when no tolerance is given', () => {
    expect(gradeNumeric({ value: 7 }, '7')).toBe(true)
    expect(gradeNumeric({ value: 7 }, '7.1')).toBe(false)
  })
  it('works through num() with its default tolerance', () => {
    const q = num('?', 10, 'kn')
    expect(gradeFill(q, '10.04')).toBe(true)
    expect(gradeFill(q, '10.2')).toBe(false)
  })
})

describe('select-all, matching, ordering, true/false', () => {
  it('multi needs exactly the right set', () => {
    expect(gradeMulti([0, 2], new Set([2, 0]))).toBe(true)
    expect(gradeMulti([0, 2], new Set([0]))).toBe(false)
    expect(gradeMulti([0, 2], new Set([0, 1, 2]))).toBe(false)
    expect(gradeMulti([0, 2], new Set([0, 1]))).toBe(false)
    expect(gradeMulti([0, 2], new Set())).toBe(false)
  })
  it('matching needs every pair, and an unmatched left fails', () => {
    const q = { pairs: [['a', '1'], ['b', '2'], ['c', '3']] as [string, string][] }
    const rights = ['3', '1', '2']
    expect(gradeMatch(q, rights, { 0: 1, 1: 2, 2: 0 })).toBe(true)
    expect(gradeMatch(q, rights, { 0: 2, 1: 1, 2: 0 })).toBe(false)
    expect(gradeMatch(q, rights, { 0: 1, 1: 2 })).toBe(false)
  })
  it('matching copes with two identical right-hand texts', () => {
    const q = { pairs: [['a', 'same'], ['b', 'same']] as [string, string][] }
    expect(gradeMatch(q, ['same', 'same'], { 0: 1, 1: 0 })).toBe(true)
  })
  it('ordering is strict about sequence and length', () => {
    expect(gradeOrder(['a', 'b', 'c'], ['a', 'b', 'c'])).toBe(true)
    expect(gradeOrder(['a', 'b', 'c'], ['a', 'c', 'b'])).toBe(false)
    expect(gradeOrder(['a', 'b', 'c'], ['a', 'b'])).toBe(false)
  })
  it('true/false maps option 0 to True', () => {
    expect(gradeTf(true, 0)).toBe(true)
    expect(gradeTf(true, 1)).toBe(false)
    expect(gradeTf(false, 1)).toBe(true)
    expect(gradeTf(false, 0)).toBe(false)
  })
})

describe('answerText', () => {
  it('describes every question kind', () => {
    const qs: [Question, string][] = [
      [{ kind: 'mcq', prompt: 'p', options: ['x', 'y'], answer: 1 }, 'y'],
      [{ kind: 'tf', prompt: 'p', answer: false }, 'False'],
      [{ kind: 'multi', prompt: 'p', options: ['x', 'y', 'z'], answers: [0, 2] }, 'x\nz'],
      [{ kind: 'match', prompt: 'p', pairs: [['a', '1']] }, 'a → 1'],
      [{ kind: 'order', prompt: 'p', items: ['a', 'b'] }, 'a → b'],
      [{ kind: 'fill', prompt: 'p', accept: ['bow'] }, 'bow'],
      [{ kind: 'fill', prompt: 'p', numeric: { value: 5, unit: 'm' } }, '5 m'],
      [{ kind: 'hotspot', prompt: 'p', target: 'bow' }, 'Bow'],
      [{ kind: 'label', prompt: 'p', diagram: 'boat', pins: [{ id: 'bow', accept: ['Bow'] }], bank: ['Bow'] }, '1. Bow'],
    ]
    for (const [q, text] of qs) expect(answerText(q)).toBe(text)
  })
})
