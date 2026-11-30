// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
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

  const renderSection = (entry: string) =>
    render(
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/s/:id" element={<SectionPage />} />
        </Routes>
      </MemoryRouter>,
    )

  it('scrolls again and focuses the lesson heading on a repeat tap of the same entry', async () => {
    const user = userEvent.setup()
    const s = SECTIONS.find(x => x.lessons.length >= 2)!
    const target = s.lessons[1]
    const spy = vi.fn()
    Element.prototype.scrollIntoView = spy
    renderSection(`/s/${s.id}`)
    const link = screen.getByRole('navigation', { name: 'Lessons in this section' }).querySelectorAll('ol a')[1] as HTMLElement
    const heading = () => document.querySelector(`#lesson-${target.id} h2`)
    // the scroll and focus run in an effect after the navigation, which can land late under load (parallel CI runs)
    const wait = { timeout: 5000 }
    await user.click(link)
    await vi.waitFor(() => expect(spy).toHaveBeenCalledTimes(1), wait)
    expect(spy.mock.contexts[0]).toBe(document.getElementById(`lesson-${target.id}`))
    await vi.waitFor(() => expect(document.activeElement).toBe(heading()), wait)
    expect(heading()).not.toBeNull()
    await user.click(link)
    await vi.waitFor(() => expect(spy).toHaveBeenCalledTimes(2), wait)
    await vi.waitFor(() => expect(document.activeElement).toBe(heading()), wait)
  }, 15_000)

  it('marks exactly the lesson in view as the current location', () => {
    const observers: { cb: IntersectionObserverCallback; els: Element[] }[] = []
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        els: Element[] = []
        constructor(cb: IntersectionObserverCallback) {
          observers.push({ cb, els: this.els })
        }
        observe(el: Element) {
          this.els.push(el)
        }
        disconnect() {}
      },
    )
    try {
      const s = SECTIONS.find(x => x.lessons.length >= 3)!
      renderSection(`/s/${s.id}`)
      const lessonsIo = observers.find(o => o.els.some(e => e.classList.contains('lesson')))!
      const enter = (i: number, on: boolean) =>
        act(() => lessonsIo.cb([{ target: document.getElementById(`lesson-${s.lessons[i].id}`)!, isIntersecting: on } as unknown as IntersectionObserverEntry], {} as IntersectionObserver))
      const current = () => [...document.querySelectorAll('.toc [aria-current="location"]')].map(a => a.textContent)
      expect(current()).toEqual([])
      enter(2, true)
      expect(current()).toEqual([s.lessons[2].title])
      enter(2, false)
      expect(current()).toEqual([s.lessons[2].title])
      enter(1, true)
      expect(current()).toEqual([s.lessons[1].title])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('scrolls a fresh ?lesson= deep link into place without moving focus', () => {
    const s = SECTIONS[0]
    const spy = vi.fn()
    Element.prototype.scrollIntoView = spy
    renderSection(`/s/${s.id}?lesson=${s.lessons[s.lessons.length - 1].id}`)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(document.body)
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
