// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QuizRunner } from './QuizRunner'
import { SECTIONS } from '../content'
import { SAIL_ALIASES, SAIL_TERMS } from '../content/terms'
import { answerText, earnedMarks, gradeList, isPerfect, listPassed } from './grade'
import { glossary, list, resolve, retryQuestions, questionKey } from './helpers'
import { questionHash } from './itemId'
import { problems } from '../test/validate'
import { gradeFill } from './grade'
import type { ListQ, Question } from './types'

vi.mock('canvas-confetti', () => ({ default: vi.fn() }))

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
beforeEach(() => {
  try {
    localStorage.clear()
  } catch {
    /* no storage */
  }
})
afterEach(cleanup)

const STAYS = list('Name the three kinds of standing rigging.', [['forestay', 'headstay'], ['backstay'], ['shrouds', 'shroud']], 'Because.', { noun: 'kind', key: 'stays' })
const withSource = (q: Question): Question => ({ ...q, source: SECTIONS[0].bank })

describe('gradeList', () => {
  it('accepts any order, aliases, plurals, case and diacritics', () => {
    expect(gradeList(STAYS, ['Shroud', 'HEADSTAY', 'back-stay']).credit).toBe(1)
    expect(gradeList(list('p', [['sécurité'], ['x']]), ['securite', 'x']).credit).toBe(1)
  })
  it('never counts one answer twice', () => {
    const g = gradeList(STAYS, ['forestay', 'headstay', 'forestay'])
    expect(g.got).toBe(1)
    expect(g.right).toEqual([true, false, false])
    expect(g.missed).toEqual([1, 2])
  })
  it('grades “name any N” against N blanks', () => {
    const anyTwo = list('p', [['a'], ['b'], ['c']], 'x', { pick: 2 })
    expect(gradeList(anyTwo, ['c', 'a']).credit).toBe(1)
    expect(gradeList(anyTwo, ['c', 'c']).credit).toBe(0.5)
    expect(gradeList(anyTwo, ['c', '']).total).toBe(2)
    expect(answerText(anyTwo)).toBe('Any 2 of:\na\nb\nc')
  })
  it('matches around an alias that fits two answers', () => {
    const ab = { answers: [['a', 'both'], ['b', 'both']] }
    expect(gradeList(ab, ['both', 'a']).got).toBe(2)
  })
  it('gives partial credit and treats blanks as wrong', () => {
    const g = gradeList(STAYS, ['backstay', '', 'bow'])
    expect(g.credit).toBeCloseTo(1 / 3)
    expect(g.total).toBe(3)
    expect(listPassed(g.credit)).toBe(false)
    expect(listPassed(4 / 5)).toBe(true)
  })
  it('describes the answer with its aliases and earns marks in proportion', () => {
    expect(answerText(STAYS)).toBe('forestay (or headstay)\nbackstay\nshrouds (or shroud)')
    expect(earnedMarks(STAYS, { correct: false, credit: 2 / 3 })).toBeCloseTo(2 / 3)
    expect(isPerfect({ correct: true, credit: 0.8 })).toBe(false)
  })
  it('is one question however the blanks are ordered; passes the content validator', () => {
    const bare = { ...STAYS, key: undefined }
    expect(questionHash(bare)).toBe(questionHash({ ...bare, answers: [...bare.answers].reverse() }))
    expect(questionKey(STAYS)).toBe(questionKey({ ...STAYS, answers: [...STAYS.answers].reverse() }))
    expect(problems(STAYS)).toEqual([])
    expect(problems(list('p', [['a'], ['a']]))).toContain('overlapping-aliases')
  })
  it('survives a retry', () => {
    const [r] = retryQuestions([{ ...resolve(STAYS), origin: STAYS }])
    expect(r.kind).toBe('list')
  })
})

describe('ListView in a quiz', () => {
  const run = (q: ListQ) => {
    render(
      <MemoryRouter>
        <QuizRunner questions={[withSource(q)]} onFinish={() => {}} onRestart={() => {}} backLabel="Back" onBack={() => {}} />
      </MemoryRouter>,
    )
  }
  it('is keyboard friendly: Enter walks the blanks then the check button, each blank is labelled', async () => {
    const user = userEvent.setup()
    run(STAYS)
    const boxes = screen.getAllByRole('textbox')
    expect(boxes).toHaveLength(3)
    expect(screen.getByLabelText(/kind 2 of 3/)).toBe(boxes[1])
    await user.type(boxes[0], 'backstay{Enter}')
    expect(document.activeElement).toBe(boxes[1])
    await user.type(boxes[1], 'shrouds{Enter}')
    await user.type(boxes[2], 'forestay{Enter}')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /check answers/i }))
    await user.keyboard('{Enter}')
    expect(screen.getByText('Every one right.')).toBeTruthy()
  })
  it('shows each blank right or wrong and the answer left unnamed', async () => {
    const user = userEvent.setup()
    run(STAYS)
    const boxes = screen.getAllByRole('textbox')
    await user.type(boxes[0], 'backstay')
    await user.type(boxes[1], 'backstay')
    await user.click(screen.getByRole('button', { name: /check answers/i }))
    expect(screen.getByText('1 of 3 right.')).toBeTruthy()
    expect(screen.getByText('forestay')).toBeTruthy()
    expect(screen.getByText(/also accepted: headstay/)).toBeTruthy()
  })
})

describe('glossary alias acceptance', () => {
  const typed = (term: string) => {
    const items = glossary(SAIL_TERMS, { noun: 'term', aliases: SAIL_ALIASES })
    const entry = SAIL_TERMS.findIndex(e => e[0] === term)
    for (let i = 0; i < 400; i++) {
      const q = resolve(items[entry])
      if (q.kind === 'fill') return q
    }
    throw new Error('no fill drawn')
  }
  it.each([
    ['Bearing away', ['bear away', 'bearing off', 'bear off', 'Bearing away']],
    ['Heading up', ['head up', 'luff up', 'luffing up']],
    ['Windward', ['upwind', 'to weather']],
    ['Leeward', ['downwind', 'lee']],
  ])('%s', (term, ok) => {
    const q = typed(term)
    for (const a of ok) expect(gradeFill(q, a), a).toBe(true)
    expect(gradeFill(q, 'sideways')).toBe(false)
  })
})
