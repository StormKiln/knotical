// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import ReviewPage from './pages-review'
import { QuizRunner } from './quiz/QuizRunner'
import { SECTIONS } from './content'
import { resolve } from './quiz/helpers'
import { questionIdIn, questionRef } from './quiz/itemId'
import { getItemHistory, recordAnswer, getExamDate } from './lib/history'
import { resetProgress, getProgress } from './lib/progress'
import type { Question } from './quiz/types'

vi.mock('canvas-confetti', () => ({ default: vi.fn() }))

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
beforeEach(() => resetProgress())
afterEach(() => {
  cleanup()
  resetProgress()
})

const DAY = 86_400_000
const sec = SECTIONS.find(s => s.bank.items.filter(i => typeof i !== 'function' && i.kind === 'mcq').length >= 3)!
/** the nth fixed (non-generator) multiple-choice item of a section, as a real question */
const fixed = (n: number) => {
  const items = sec.bank.items.filter(i => typeof i !== 'function' && i.kind === 'mcq')
  const q = resolve(items[n])
  return { q, id: questionIdIn(sec.id, q) }
}
const page = () =>
  render(
    <MemoryRouter>
      <ReviewPage />
    </MemoryRouter>,
  )

describe('review page', () => {
  it('explains the empty deck', () => {
    page()
    expect(screen.getByRole('heading', { name: 'Your deck is empty' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Review \d+ now/ })).toBeNull()
  })

  it('shows the due count, starts a session and records answers', async () => {
    const user = userEvent.setup()
    const a = fixed(0)
    const b = fixed(1)
    const longAgo = Date.now() - 3 * DAY
    for (const x of [a, b]) recordAnswer(x.id, { sec: sec.id, kind: x.q.kind }, false, longAgo)
    page()
    expect(screen.getByRole('heading', { name: 'questions are due' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Review 2 now' }))
    expect(screen.getByText('Question 1 of 2')).toBeTruthy()
    // answer the first by clicking any option; whichever it is, the attempt is recorded against the same id
    const radios = screen.getAllByRole('radio')
    await user.click(radios[0])
    const total = [a.id, b.id].reduce((n, id) => n + (getItemHistory(id)?.attempts ?? 0), 0)
    expect(total).toBe(3) // two earlier misses plus the one answer just given
  })

  it('says all caught up when nothing is due, and offers the shakiest anyway', async () => {
    const user = userEvent.setup()
    const a = fixed(0)
    recordAnswer(a.id, { sec: sec.id, kind: a.q.kind }, true, Date.now())
    page()
    expect(screen.getByRole('heading', { name: 'All caught up' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /shakiest anyway/ }))
    expect(screen.getByText('Question 1 of 1')).toBeTruthy()
  })

  it('retires due items whose question no longer exists instead of showing a blank session', async () => {
    const user = userEvent.setup()
    recordAnswer(`${sec.id}:mcq:vanished`, { sec: sec.id, kind: 'mcq' }, false, Date.now() - 3 * DAY)
    page()
    await user.click(screen.getByRole('button', { name: 'Review 1 now' }))
    expect(screen.getByRole('heading', { name: 'Nothing to ask' })).toBeTruthy()
    expect(getItemHistory(`${sec.id}:mcq:vanished`)).toBeUndefined()
  })

  it('lists weak sections and lets the student set and clear an exam date', async () => {
    const user = userEvent.setup()
    for (let i = 0; i < 4; i++) recordAnswer(`${sec.id}:mcq:q${i}`, { sec: sec.id, kind: 'mcq' }, false, Date.now())
    page()
    const list = screen.getByRole('list')
    expect(within(list).getByText(sec.short)).toBeTruthy()
    expect(within(list).getByText(/Needs work/)).toBeTruthy()
    const input = screen.getByLabelText(/Exam date/) as HTMLInputElement
    await user.type(input, '2099-06-01')
    expect(getExamDate()).toBe('2099-06-01')
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(getExamDate()).toBeUndefined()
  })
})

describe('recording from the quiz runner', () => {
  const run = (qs: Question[], practice = false) =>
    render(
      <MemoryRouter>
        <QuizRunner questions={qs} onFinish={() => {}} onRestart={() => {}} backLabel="Back" onBack={() => {}} practice={practice} />
      </MemoryRouter>,
    )
  const q = (): Question => ({ kind: 'mcq', prompt: 'Which?', options: ['right', 'wrong'], answer: 0, source: sec.bank, lesson: 'coiling' })

  it('records each first answer once, with section, lesson and result', async () => {
    const user = userEvent.setup()
    const question = q()
    run([question])
    await user.click(screen.getByRole('radio', { name: /wrong/ }))
    await user.click(screen.getByRole('radio', { name: /right/ })) // a later click does not count
    const ref = questionRef(question)!
    expect(getItemHistory(ref.id)).toMatchObject({ sec: sec.id, lesson: 'coiling', kind: 'mcq', attempts: 1, correct: 0, lastOk: false, box: 0 })
  })

  it('does not record practice retries', async () => {
    const user = userEvent.setup()
    run([q()], true)
    await user.click(screen.getByRole('radio', { name: /right/ }))
    expect(Object.keys(getProgress().history)).toHaveLength(0)
  })

  it('skips questions with no known section', async () => {
    const user = userEvent.setup()
    run([{ ...q(), source: undefined }])
    await user.click(screen.getByRole('radio', { name: /right/ }))
    expect(Object.keys(getProgress().history)).toHaveLength(0)
  })
})
