// @vitest-environment jsdom
import { Suspense } from 'react'
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import DrillPage from './pages-drill'
import { getProgress, resetProgress } from './lib/progress'

vi.mock('canvas-confetti', () => ({ default: vi.fn() }))

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({
    matches: false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
})
beforeEach(() => resetProgress())
afterEach(() => {
  cleanup()
  resetProgress()
})

it('a drill sitting climbs each scene one review box at most (a miss still counts)', async () => {
  const user = userEvent.setup()
  await act(async () => {
    render(
      <MemoryRouter initialEntries={['/drill/sailing']}>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/drill/:skill" element={<DrillPage />} />
          </Routes>
        </Suspense>
      </MemoryRouter>,
    )
  })
  const enabled = () => [...document.querySelectorAll<HTMLButtonElement>('.q-card .opt')].filter(o => !o.disabled)
  // learn each scene's right option, so repeats of a scene are answered right
  const known = new Map<string, string>()
  const label = (el: Element) => (el.textContent ?? '').replace(/^[A-Z0-9✓✗]/, '').replace(/, (your answer|correct).*$/, '')
  const ANSWERS = 70
  for (let i = 0; i < ANSWERS; i++) {
    await waitFor(() => expect(enabled().length || document.querySelector('input[aria-label="Your answer"]:not(:disabled)') ? 1 : 0, `question ${i}`).toBeGreaterThan(0), { timeout: 20_000 })
    const typed = document.querySelector<HTMLInputElement>('input[aria-label="Your answer"]')
    if (typed && !typed.disabled) {
      // a typed question: answer it wrong; it still counts, and is not tracked as a repeat-right
      await user.type(typed, 'zzz')
      await user.click(document.querySelector<HTMLElement>('.btn.submit')!)
      await user.click(await screen.findByRole('button', { name: 'Next question' }))
      continue
    }
    const opts = enabled()
    const key = document.querySelector('.q-prompt')!.textContent + (document.querySelector('.q-visual')?.innerHTML ?? '') + opts.map(label).sort().join('|')
    await user.click(opts.find(o => label(o) === known.get(key)) ?? opts[0])
    const submit = document.querySelector<HTMLElement>('.btn.submit')
    if (submit) await user.click(submit)
    known.set(key, label(document.querySelector('.opt.correct')!))
    await user.click(await screen.findByRole('button', { name: 'Next question' }))
  }
  const entries = Object.values(getProgress().history)
  expect(entries.length).toBeGreaterThan(0)
  // 70 answers over a small pool: scenes came round again, yet no scene was credited with a second right answer
  expect(entries.reduce((n, e) => n + e.attempts, 0)).toBeLessThan(ANSWERS)
  for (const e of entries) expect(e.correct).toBeLessThanOrEqual(1)
  // the drill's own totals still count every answer
  expect(getProgress().drill?.answered.sailing).toBe(ANSWERS)
}, 60_000)
