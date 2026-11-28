import { describe, expect, it } from 'vitest'
import { problems } from './validate'
import type { Question } from '../quiz/types'

/** The validator used by the property test must itself catch the defects it exists to find. */
describe('problems()', () => {
  const bad: [string, Question, string][] = [
    ['duplicate options', { kind: 'mcq', prompt: 'p', options: ['Jib', 'jib', 'Genoa'], answer: 0 }, 'duplicate-options'],
    ['answer out of range', { kind: 'mcq', prompt: 'p', options: ['a', 'b'], answer: 2 }, 'answer-out-of-range'],
    ['positional option', { kind: 'mcq', prompt: 'p', options: ['a', 'b', 'All of the above'], answer: 0 }, 'positional-option'],
    ['empty select-all', { kind: 'multi', prompt: 'p', options: ['a', 'b', 'c'], answers: [] }, 'no-correct-answer'],
    ['every option correct', { kind: 'multi', prompt: 'p', options: ['a', 'b', 'c'], answers: [0, 1, 2] }, 'every-option-correct'],
    ['duplicate match right', { kind: 'match', prompt: 'p', pairs: [['a', 'x'], ['b', 'x']] }, 'duplicate-right'],
    ['duplicate order step', { kind: 'order', prompt: 'p', items: ['a', 'A', 'b'] }, 'duplicate-items'],
    ['fill with nothing accepted', { kind: 'fill', prompt: 'p', accept: [] }, 'no-accepted-answer'],
    ['unknown hotspot', { kind: 'hotspot', prompt: 'p', target: 'nope' }, 'unknown-hotspot-target'],
    ['broken text', { kind: 'tf', prompt: 'The answer is undefined', answer: true }, 'broken-prompt-text'],
  ]
  it.each(bad)('flags %s', (_, q, code) => expect(problems(q)).toContain(code))

  it('passes a sound question of each kind', () => {
    const good: Question[] = [
      { kind: 'mcq', prompt: 'p', options: ['a', 'b', 'c'], answer: 1 },
      { kind: 'multi', prompt: 'p', options: ['a', 'b', 'c'], answers: [0, 2] },
      { kind: 'match', prompt: 'p', pairs: [['a', 'x'], ['b', 'y']] },
      { kind: 'order', prompt: 'p', items: ['a', 'b'] },
      { kind: 'fill', prompt: 'p', accept: ['bow'] },
      { kind: 'fill', prompt: 'p', numeric: { value: 3, tol: 0.1 } },
      { kind: 'hotspot', prompt: 'p', target: 'bow' },
      { kind: 'tf', prompt: 'p', answer: false },
    ]
    for (const q of good) expect(problems(q), q.kind).toEqual([])
  })
})
