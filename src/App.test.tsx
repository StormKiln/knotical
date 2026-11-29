// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

vi.mock('canvas-confetti', () => ({ default: vi.fn() }))

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
afterEach(() => {
  cleanup()
  window.location.hash = ''
})

describe('route focus (#303)', () => {
  it('leaves focus alone on a fresh visit, then moves it to the new page h1 after in-app navigation', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByRole('heading', { level: 1 }, { timeout: 10_000 })
    expect(document.activeElement).toBe(document.body)
    await user.click(within(document.querySelector('.topnav') as HTMLElement).getByRole('link', { name: 'Mock exam' }))
    const h1 = await screen.findByRole('heading', { level: 1, name: 'Mock exam' }, { timeout: 10_000 })
    await vi.waitFor(() => expect(document.activeElement).toBe(h1))
    expect(h1.getAttribute('tabindex')).toBe('-1')
  })

  it('moves focus to the first question when the exam starts', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/exam'
    render(<App />)
    await user.click(await screen.findByRole('button', { name: 'Start the exam' }, { timeout: 10_000 }))
    await vi.waitFor(() => expect(document.activeElement?.classList.contains('q-prompt')).toBe(true))
  })
})
