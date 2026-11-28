// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import SectionPage from './pages-section'
import { QuizPage } from './pages-quiz'
import { SECTIONS } from './content'

vi.mock('canvas-confetti', () => ({ default: vi.fn() }))
// two plain multiple-choice questions, so the test does not depend on which question types the random draw picks
vi.mock('./quiz/helpers', async orig => ({
  ...(await orig<typeof import('./quiz/helpers')>()),
  buildQuiz: (banks: { items: unknown[] }[]) => [1, 2].map(n => ({ kind: 'mcq', prompt: `Q${n}`, options: ['right', 'wrong'], answer: 0, source: banks[0] })),
}))

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
afterEach(cleanup)

describe('lesson table of contents (HashRouter-safe links)', () => {
  it('links to the shareable /s/<id>?lesson=<lessonId> route, not a bare #fragment', () => {
    const s = SECTIONS[0]
    render(
      <MemoryRouter initialEntries={[`/s/${s.id}`]}>
        <Routes>
          <Route path="/s/:id" element={<SectionPage />} />
        </Routes>
      </MemoryRouter>,
    )
    const toc = screen.getByRole('navigation', { name: 'Lessons in this section' })
    const links = [...toc.querySelectorAll('ol a')] as HTMLAnchorElement[]
    expect(links).toHaveLength(s.lessons.length)
    links.forEach((a, i) => expect(a.getAttribute('href')).toBe(`/s/${s.id}?lesson=${s.lessons[i].id}`))
  })
})

describe('quiz page', () => {
  it('starts fresh when only the section id changes', async () => {
    const user = userEvent.setup()
    const [a, b] = SECTIONS
    render(
      <MemoryRouter initialEntries={[`/s/${a.id}/quiz`]}>
        <Link to={`/s/${b.id}/quiz`}>go</Link>
        <Routes>
          <Route path="/s/:id/quiz" element={<QuizPage />} />
        </Routes>
      </MemoryRouter>,
    )
    const marks = () => [...document.querySelectorAll('.passage-mark')].map(m => [...m.classList].find(c => ['pending', 'ok', 'no', 'done'].includes(c)))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(`${a.short} quiz`)
    await user.click(screen.getByRole('radio', { name: /right/ }))
    expect(marks()[0]).toBe('ok')
    await user.click(screen.getByRole('link', { name: 'go' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(`${b.short} quiz`)
    expect(marks().every(m => m === 'pending')).toBe(true)
  })
})
