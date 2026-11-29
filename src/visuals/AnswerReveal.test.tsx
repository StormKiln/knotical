// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SECTIONS } from '../content'
import { QuizRunner } from '../quiz/QuizRunner'
import { QuestionView } from '../quiz/QuestionView'
import type { Question } from '../quiz/types'
import { Visual } from './Visual'
import { Revealed } from './reveal'
import { hasReveal } from './AnswerReveal'
import { rowCase } from './rightOfWay'
import { pickedRowAnswer } from './rowPick'
import { Given } from './reveal'

vi.mock('canvas-confetti', () => ({ default: vi.fn() }))
// reduced motion: every reveal is drawn in its final state at once
vi.mock('framer-motion', async orig => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => true }))
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
afterEach(cleanup)

/** Every picture question the banks can ask, generators drawn several times. */
function pictureQuestions(): Question[] {
  const out: Question[] = []
  for (const s of SECTIONS)
    for (const item of s.bank.items) {
      const draws = typeof item === 'function' ? Array.from({ length: 10 }, item) : [item]
      for (const q of draws) if (q.visual) out.push(q)
    }
  return out
}

describe('quiz pictures show the answer (#379)', () => {
  it('a figure with an answered state draws it, and names the outcome only once answered', () => {
    const revealing = pictureQuestions().filter(q => hasReveal(q.visual!))
    // every kind of picture the issue lists is reachable from the banks
    const types = new Set(revealing.map(q => q.visual!.type))
    for (const t of ['row', 'fleet', 'lights', 'pos', 'range', 'channel', 'anchorage', 'telltales', 'turn', 'heel']) expect(types, t).toContain(t)
    for (const q of revealing) {
      const asked = render(<Visual spec={q.visual!} />)
      const before = asked.container.innerHTML
      asked.unmount()
      const answered = render(<Revealed.Provider value><Visual spec={q.visual!} /></Revealed.Provider>)
      expect(answered.container.querySelector('svg'), q.visual!.type).not.toBeNull()
      expect(answered.container.innerHTML).not.toBe(before)
      expect(answered.container.innerHTML, q.visual!.type).not.toMatch(/NaN|undefined/)
      expect(screen.getByRole('button', { name: 'Play again' })).toBeTruthy()
      answered.unmount()
    }
  })

  it('does nothing for a picture with no answer to show', () => {
    const { container } = render(<Revealed.Provider value><Visual spec={{ type: 'buoy', buoy: 'port' }} /></Revealed.Provider>)
    expect(container.querySelector('.q-reveal')).toBeNull()
  })

  it('a right-of-way picture draws the avoiding action once the question is answered, not before', () => {
    const c = rowCase('crossing')
    const q: Question = { kind: 'mcq', prompt: c.stem, options: ['a', 'b'], answer: 0, visual: { type: 'row', scenario: c.scenario, avoid: { kind: c.kind, answer: c.answer } } }
    const { container, rerender } = render(<QuestionView q={q} locked={false} reveal={false} onAnswer={() => {}} />)
    expect(container.querySelector('.avoid-track')).toBeNull()
    rerender(<QuestionView q={q} locked reveal={false} onAnswer={() => {}} />)
    expect(container.querySelector('.avoid-track')).toBeNull() // exam mode: not before the results
    rerender(<QuestionView q={q} locked reveal onAnswer={() => {}} />)
    expect(container.querySelector('.avoid-track')).not.toBeNull()
    expect(container.querySelector('svg')!.getAttribute('aria-label')).toMatch(/alters course/)
  })

  it('Play again replays the figure', () => {
    const c = rowCase('crossing')
    const spec = { type: 'row' as const, scenario: c.scenario, avoid: { kind: c.kind, answer: c.answer } }
    const { container } = render(<Revealed.Provider value><Visual spec={spec} /></Revealed.Provider>)
    const first = container.querySelector('svg')
    fireEvent.click(screen.getByRole('button', { name: 'Play again' }))
    expect(container.querySelector('svg')).not.toBe(first)
  })
})

describe('results review keeps the picture (#381)', () => {
  const buoy: Question = { kind: 'mcq', prompt: 'What is this buoy?', options: ['right', 'wrong'], answer: 0, visual: { type: 'buoy', buoy: 'port' }, source: SECTIONS[0].bank }
  const hotspot: Question = { kind: 'hotspot', prompt: 'Tap the rudder', target: 'rudder', source: SECTIONS[0].bank }

  it('shows the figure of a missed picture question, and the boat of a missed hotspot', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <QuizRunner questions={[buoy, hotspot]} onFinish={() => {}} onRestart={() => {}} backLabel="Back" onBack={() => {}} />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('radio', { name: /wrong/ }))
    await user.click(screen.getByRole('button', { name: 'Next question' }))
    await user.selectOptions(screen.getByLabelText(/Choose from the list/), 'bow')
    await user.click(screen.getByRole('button', { name: 'Check answer' }))
    await user.click(screen.getByRole('button', { name: 'See results' }))
    const figures = document.querySelectorAll('.review-item .review-figure')
    expect(figures).toHaveLength(2)
    expect(figures[0].querySelector('svg')).not.toBeNull()
    expect(figures[1].querySelector('svg')).not.toBeNull()
    // the text answer stays the primary content
    expect(screen.getAllByText('You said')).toHaveLength(2)
  })
})

describe('your answer beside the right one (#381, #379)', () => {
  it('reads the picked boat out of the "You said" text', () => {
    expect(pickedRowAnswer('Boat B keeps clear')).toBe('B')
    expect(pickedRowAnswer('Both alter course to starboard')).toBe('both')
    expect(pickedRowAnswer('Boat A keeps clear; B stands on')).toBe('A')
    expect(pickedRowAnswer('Give way: you are on port tack (Rule 12)', 'A')).toBe('A')
    expect(pickedRowAnswer('Stand on: B is on port tack', 'A')).toBe('B')
    expect(pickedRowAnswer('Both alter course to port')).toBeUndefined()
    expect(pickedRowAnswer(undefined)).toBeUndefined()
  })

  it('the review draws a missed right-of-way question twice: what you chose and the correct one', async () => {
    const c = rowCase('crossing')
    const wrong = c.answer === 'A' ? 'B' : 'A'
    const q: Question = { kind: 'mcq', prompt: c.stem, options: [`Boat ${c.answer} keeps clear`, `Boat ${wrong} keeps clear`], answer: 0, visual: { type: 'row', scenario: c.scenario, avoid: { kind: c.kind, answer: c.answer } }, source: SECTIONS[0].bank }
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <QuizRunner questions={[q]} onFinish={() => {}} onRestart={() => {}} backLabel="Back" onBack={() => {}} />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('radio', { name: new RegExp(`Boat ${wrong} keeps clear`) }))
    await user.click(screen.getByRole('button', { name: 'See results' }))
    const cmp = document.querySelector('.review-compare')
    expect(cmp).not.toBeNull()
    expect(cmp!.querySelectorAll('svg')).toHaveLength(2)
    expect(cmp!.textContent).toContain('Your answer')
  })

  it('the best-spot chart also draws the swing circle of the spot you picked', () => {
    const anchorage = pictureQuestions().find(q => q.visual?.type === 'anchorage' && q.visual.keyed && q.visual.letters.length > 1)!
    const v = anchorage.visual as Extract<typeof anchorage.visual, { type: 'anchorage' }>
    const other = v.letters.find(l => l !== v!.keyed!.spot)!
    const circles = (given?: string) => {
      const r = render(
        <Revealed.Provider value>
          <Given.Provider value={given}>
            <Visual spec={v} />
          </Given.Provider>
        </Revealed.Provider>,
      )
      const n = r.container.querySelectorAll('circle[stroke-dasharray="7 5"]').length
      r.unmount()
      return n
    }
    expect(circles(`Spot ${other}`)).toBe(circles(undefined) + 1)
  })
})

describe('tide and scope items show their figure once answered (#384)', () => {
  const withFigures = () => pictureQuestions().filter(q => q.visual && (q.visual.type === 'scope' || (q.visual.type === 'tidegraph' && q.visual.reveal)))
  it('are reachable from the banks, draw nothing while asked and the figure once answered', () => {
    const qs = withFigures()
    expect(new Set(qs.map(q => q.visual!.type))).toEqual(new Set(['scope', 'tidegraph']))
    for (const q of qs) {
      const asked = render(<Visual spec={q.visual!} />)
      expect(asked.container.querySelector('svg'), q.prompt).toBeNull()
      asked.unmount()
      const answered = render(<Revealed.Provider value><Visual spec={q.visual!} /></Revealed.Provider>)
      expect(answered.container.querySelector('svg'), q.prompt).not.toBeNull()
      expect(answered.container.innerHTML).not.toMatch(/NaN|undefined/)
      answered.unmount()
    }
  })
  it('the rode figure ends on the keyed length', () => {
    const q = withFigures().find(x => x.visual!.type === 'scope')!
    const v = q.visual as Extract<NonNullable<typeof q.visual>, { type: 'scope' }>
    const { container } = render(<Revealed.Provider value><Visual spec={v} /></Revealed.Provider>)
    expect(container.textContent).toContain(`= ${(v.charted + v.rise + v.bow) * v.ratio} ft`)
  })
})
