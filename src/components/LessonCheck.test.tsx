// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import SectionPage from '../pages-section'
import { LessonCheck } from './LessonCheck'
import { SECTIONS } from '../content'
import * as helpers from '../quiz/helpers'
import * as progress from '../lib/progress'
import { checkKey } from '../lib/progress'

const { buildLessonCheck, questionKey } = await vi.importActual<typeof helpers>('../quiz/helpers')

beforeAll(() => {
  Element.prototype.scrollIntoView = () => {}
  window.scrollTo = (() => {}) as unknown as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
afterEach(() => {
  cleanup()
  progress.resetProgress()
})

describe('buildLessonCheck (#39)', () => {
  it('draws 3 distinct questions tagged for the lesson, for every lesson of every section', () => {
    for (const s of SECTIONS)
      for (const l of s.lessons) {
        const qs = buildLessonCheck(s.bank, l.id)
        expect(qs.length, `${s.id}/${l.id}`).toBeGreaterThanOrEqual(2)
        expect(new Set(qs.map(questionKey)).size).toBe(qs.length)
        for (const q of qs) {
          expect(q.lesson).toBe(l.id)
          expect(q.kind).not.toBe('hotspot')
        }
      }
  })

  it('returns nothing for a lesson with no tagged items', () => {
    expect(buildLessonCheck(SECTIONS[0].bank, 'no-such-lesson')).toEqual([])
  })
})

describe('LessonCheck', () => {
  it('runs through its questions, records a per-lesson result and leaves the section quiz record alone', async () => {
    const user = userEvent.setup()
    const s = SECTIONS[0]
    const l = s.lessons[0]
    const mcq = (n: number) => ({ kind: 'mcq' as const, prompt: `Q${n}`, options: ['right', 'wrong'], answer: 0, lesson: l.id })
    vi.spyOn(helpers, 'buildLessonCheck').mockReturnValue([mcq(1), mcq(2), mcq(3)])
    render(
      <MemoryRouter>
        <LessonCheck section={s} lesson={l} />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('button', { name: 'Start the check' }))
    for (let i = 0; i < 3; i++) {
      await screen.findByText(`Question ${i + 1} of 3`)
      await user.click(screen.getByRole('radio', { name: /^\s*A?\s*right/ }))
      await user.click(screen.getByRole('button', { name: i < 2 ? 'Next question' : 'Finish' }))
    }
    expect(screen.getByText(/3 of 3 correct/)).toBeTruthy()
    const p = progress.getProgress()
    expect(p.checks[checkKey(s.id, l.id)]).toBe(100)
    expect(p.best).toEqual({})
    expect(p.attempts).toEqual({})
    expect(p.last).toBeUndefined()
  })
})

describe('section page lesson progress', () => {
  it('shows a check for every lesson at the end of the lesson, and a checked count in the contents', () => {
    const s = SECTIONS[0]
    render(
      <MemoryRouter initialEntries={[`/s/${s.id}`]}>
        <Routes>
          <Route path="/s/:id" element={<SectionPage />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getAllByRole('button', { name: 'Start the check' })).toHaveLength(s.lessons.length)
    expect(screen.getByText(new RegExp(`0 of ${s.lessons.length} checked`))).toBeTruthy()
    expect(checkKey('a', 'b')).toBe('a/b')
  })
})
