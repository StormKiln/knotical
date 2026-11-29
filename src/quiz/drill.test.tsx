// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SECTIONS } from '../content'
import { DRILL_SKILLS, drillItems, nextDrillQuestion, remember } from './drillPool'
import { QuizRunner } from './QuizRunner'
import { STREAK_MIN, trailingStreak } from './Streak'
import { parseDrill, withBestStreak, withDrillAnswer } from '../lib/drillStats'
import { getProgress, parseProgress, resetProgress } from '../lib/progress'
import { QUIZ_KEY, recordStreak, recordDrillAnswer, setHideStreaks } from '../lib/drill'
import { questionKey } from './helpers'
import type { Question } from './types'

const confetti = vi.hoisted(() => vi.fn())
vi.mock('canvas-confetti', () => ({ default: confetti }))

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
beforeEach(() => {
  resetProgress()
  confetti.mockClear()
})
afterEach(cleanup)

const section = (id: string) => SECTIONS.find(s => s.id === id)!

describe('drill pool', () => {
  for (const skill of DRILL_SKILLS) {
    it(`${skill.id}: has scenario generators that yield many distinct questions`, () => {
      const s = section(skill.section)
      const items = drillItems(s)
      expect(items.length).toBeGreaterThanOrEqual(4)
      const seen = new Set<string>()
      let recent: string[] = []
      for (let i = 0; i < 60; i++) {
        const q = nextDrillQuestion(s, items, recent)
        expect(q.visual).toBeTruthy()
        expect(q.source).toBe(s.bank)
        seen.add(questionKey(q))
        recent = remember(recent, q)
      }
      expect(seen.size).toBeGreaterThanOrEqual(12)
    })
  }

  it('does not repeat one of the last few questions back to back', () => {
    const s = section('rules')
    const items = drillItems(s)
    let recent: string[] = []
    let prev = ''
    for (let i = 0; i < 80; i++) {
      const q = nextDrillQuestion(s, items, recent)
      expect(questionKey(q)).not.toBe(prev)
      prev = questionKey(q)
      recent = remember(recent, q)
    }
  })
})

describe('streaks', () => {
  const a = (correct: boolean) => ({ correct })
  it('counts right answers back from the latest answered question', () => {
    expect(trailingStreak([a(true), a(true), a(true), null, null])).toBe(3)
    expect(trailingStreak([a(true), a(false), a(true), a(true)])).toBe(2)
    expect(trailingStreak([a(true), a(false)])).toBe(0)
    expect(trailingStreak([null, null])).toBe(0)
  })
})

describe('drill stats in progress', () => {
  it('survive a save and reload, and old saves without them still load', () => {
    recordDrillAnswer('rules', true)
    recordDrillAnswer('rules', false)
    recordStreak('rules', 4)
    recordStreak('rules', 2)
    const back = parseProgress(JSON.stringify(getProgress()))
    expect(back.drill).toEqual({ best: { rules: 4 }, answered: { rules: 2 }, right: { rules: 1 } })
    const old = parseProgress(JSON.stringify({ best: { parts: 80 }, attempts: {}, visited: {}, checks: {} }))
    expect(old.best.parts).toBe(80)
    expect(old.drill).toBeUndefined()
  })
  it('cleans up hand-edited junk', () => {
    expect(parseDrill('x')).toBeUndefined()
    expect(parseDrill({ best: { a: -1, b: 'x', c: 3 }, answered: { c: 2 }, right: { c: 9 } })).toEqual({ best: { c: 3 }, answered: { c: 2 }, right: { c: 2 } })
  })
  it('only ever raises a best streak', () => {
    expect(withBestStreak(withBestStreak(undefined, 'k', 5), 'k', 3).best.k).toBe(5)
    expect(withDrillAnswer(undefined, 'k', true)).toEqual({ best: {}, answered: { k: 1 }, right: { k: 1 } })
  })
  it('hiding streaks is remembered and reversible', () => {
    setHideStreaks(true)
    expect(getProgress().drill?.hideStreaks).toBe(true)
    setHideStreaks(false)
    expect(getProgress().drill?.hideStreaks).toBeUndefined()
  })
})

describe('streak chip in a quiz', () => {
  const qs = (n: number): Question[] => Array.from({ length: n }, (_, i) => ({ kind: 'mcq', prompt: `Q${i}`, options: ['right', 'w1', 'w2'], answer: 0, source: SECTIONS[0].bank }) as Question)
  let asked = 0
  beforeEach(() => {
    asked = 0
  })
  const answerAll = async (user: ReturnType<typeof userEvent.setup>, rights: boolean[]) => {
    for (const ok of rights) {
      await screen.findByText(`Q${asked++}`)
      await user.click(screen.getByRole('radio', { name: ok ? 'right' : 'w1' }))
      await user.click(screen.getByRole('button', { name: /next question|see results/i }))
    }
  }
  it('appears at three in a row, in text, and goes quietly on a miss', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <QuizRunner questions={qs(6)} onFinish={() => {}} onRestart={() => {}} backLabel="Back" onBack={() => {}} />
      </MemoryRouter>,
    )
    await answerAll(user, [true, true])
    expect(document.querySelector('.streak-chip')).toBeNull()
    await answerAll(user, [true])
    expect(document.querySelector('.streak-chip')?.textContent).toContain(`${STREAK_MIN} in a row`)
    expect(getProgress().drill?.best[QUIZ_KEY]).toBe(3)
    await answerAll(user, [false])
    await waitFor(() => expect(document.querySelector('.streak-chip')).toBeNull())
    expect(screen.queryByText(/lost|broke|streak/i)).toBeNull()
    expect(getProgress().drill?.best[QUIZ_KEY]).toBe(3)
  })
  it('bursts confetti once at ten, and not when the streak chip is hidden', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <QuizRunner questions={qs(12)} onFinish={() => {}} onRestart={() => {}} backLabel="Back" onBack={() => {}} />
      </MemoryRouter>,
    )
    await answerAll(user, Array(9).fill(true))
    expect(confetti).not.toHaveBeenCalled()
    await answerAll(user, [true])
    expect(confetti).toHaveBeenCalledTimes(1)
    expect(confetti.mock.calls[0][0].particleCount).toBe(30)
  })
  it('is off when the runner is told streak={false} (the exam, even with answers shown each time)', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <QuizRunner questions={qs(5)} streak={false} onFinish={() => {}} onRestart={() => {}} backLabel="Back" onBack={() => {}} />
      </MemoryRouter>,
    )
    await answerAll(user, [true, true, true, true])
    expect(document.querySelector('.streak-chip')).toBeNull()
    expect(getProgress().drill?.best[QUIZ_KEY]).toBeUndefined()
  })
  it('hiding moves focus to the Next button, and only the sr-only text is a live region', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <QuizRunner questions={qs(6)} onFinish={() => {}} onRestart={() => {}} backLabel="Back" onBack={() => {}} />
      </MemoryRouter>,
    )
    await answerAll(user, [true, true, true])
    await screen.findByText(/in a row/, { selector: '.streak-chip span' })
    const live = [...document.querySelectorAll('.streak-slot [aria-live]')]
    expect(live.length).toBe(1)
    expect(live[0].classList.contains('sr-only')).toBe(true)
    expect(live[0].textContent).toBe('3 in a row')
    await user.click(screen.getByRole('button', { name: 'Hide streak counts' }))
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: /next question/i })))
  })
  it('does not show in the mock exam (answers held back)', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <QuizRunner questions={qs(5)} deferFeedback onFinish={() => {}} onRestart={() => {}} backLabel="Back" onBack={() => {}} />
      </MemoryRouter>,
    )
    await answerAll(user, [true, true, true, true])
    expect(document.querySelector('.streak-chip')).toBeNull()
  })
})
