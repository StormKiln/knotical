// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QuizRunner } from './QuizRunner'
import { SECTIONS } from '../content'
import type { Label, Question } from './types'
import { labelDeck, labelRig, labelRigFront } from './labels'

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

const q = (over: Partial<Label> = {}): Label => ({
  kind: 'label',
  diagram: 'points',
  key: 'label:test',
  prompt: 'Name the points of sail.',
  pins: [
    { id: 'a', accept: ['Close-hauled', 'close hauled'], def: 'Close to the wind.', heading: 314 },
    { id: 'b', accept: ['Close reach'], heading: 66 },
    { id: 'c', accept: ['Beam reach'], heading: 270 },
    { id: 'd', accept: ['Broad reach'], heading: 132 },
    { id: 'e', accept: ['Running'], heading: 172 },
  ],
  bank: ['Beam reach', 'Running', 'Tacking', 'Close reach', 'Gybing', 'Close-hauled', 'Broad reach', 'Heaving to'],
  explain: 'Because.',
  source: SECTIONS[0].bank,
  ...over,
})

function setup(questions: Question[], defer = false) {
  const user = userEvent.setup()
  const onFinish = vi.fn()
  render(
    <MemoryRouter>
      <QuizRunner questions={questions} deferFeedback={defer} onFinish={onFinish} onRestart={() => {}} backLabel="Back" onBack={() => {}} />
    </MemoryRouter>,
  )
  return { user, onFinish }
}

describe('label-the-diagram question', () => {
  it('types names, gets partial credit and per-pin feedback', async () => {
    const { user } = setup([q(), { kind: 'tf', prompt: 'x', answer: true, source: SECTIONS[0].bank }])
    const boxes = screen.getAllByRole('textbox')
    expect(boxes).toHaveLength(5)
    await user.type(boxes[0], 'close hauled')
    await user.type(boxes[1], 'beam reach')
    await user.type(boxes[2], 'Beam reach{Enter}')
    expect(document.activeElement).toBe(boxes[3]) // Enter moves to the next pin
    await user.type(boxes[3], 'broad reach')
    await user.type(boxes[4], 'running')
    await user.click(screen.getByRole('button', { name: /Check labels/ }))
    expect(screen.getByText(/labels right/, { selector: '.label-score' }).textContent).toContain('4')
    const rows = screen.getAllByRole('listitem').filter(li => li.classList.contains('label-row'))
    expect(rows.map(r => (r.classList.contains('right') ? 'right' : r.classList.contains('wrong') ? 'wrong' : '?'))).toEqual(['right', 'wrong', 'right', 'right', 'right'])
    expect(within(rows[1]).getByText('Close reach')).toBeTruthy() // the right name for a missed pin
    expect(screen.getByText(/4 of 5 labels right/, { selector: '.verdict' })).toBeTruthy()
    // 80% counts as correct, so the track marks it right
    expect([...document.querySelectorAll('.passage-mark')][0].classList.contains('ok')).toBe(true)
  })

  it('works from a word bank: pick a pin, then a word, and a word moves between pins', async () => {
    const { user } = setup([q()])
    await user.click(screen.getByRole('radio', { name: 'Word bank' }))
    expect(localStorage.getItem('knotical:label-mode')).toBe('bank')
    expect(screen.getByRole('group', { name: 'Word bank' }).querySelectorAll('button')).toHaveLength(8)
    const place = (w: string) => user.click(within(screen.getByRole('group', { name: 'Word bank' })).getByRole('button', { name: new RegExp(`^${w}`) }))
    await place('Close-hauled') // goes to the first empty pin, then moves on
    await place('Close reach')
    await user.click(screen.getByRole('button', { name: /Pin 4/ }))
    await place('Broad reach')
    await place('Close-hauled') // moves from pin 1 to the active pin
    expect(screen.getByRole('button', { name: /Pin 1/ }).textContent).toContain('Choose a word')
    await user.click(screen.getByRole('button', { name: 'Clear pin 2' }))
    expect(screen.getByRole('button', { name: /Pin 2/ }).textContent).toContain('Choose a word')
    await user.click(screen.getByRole('button', { name: /Check labels/ }))
    expect(screen.getByText(/labels right/, { selector: '.verdict' })).toBeTruthy()
  })

  it('hides the verdict until the end in an exam, then shows the diagram marked right and wrong in the review', async () => {
    const mark = { ...q(), marks: 5 }
    const { user, onFinish } = setup([mark, { kind: 'tf', prompt: 'x', answer: true, source: SECTIONS[0].bank }], true)
    await user.type(screen.getAllByRole('textbox')[0], 'close hauled')
    await user.click(screen.getByRole('button', { name: /Check labels/ }))
    expect(document.querySelector('.feedback')).toBeNull()
    expect(document.querySelector('.label-score')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Next question' }))
    await user.click(await screen.findByRole('radio', { name: 'True' }))
    await user.click(screen.getByRole('button', { name: 'See results' }))
    // 1 of 5 pins = 1 of 5 marks, plus the true/false mark: 2 of 6
    expect(screen.getByText(/2 of 6 marks/)).toBeTruthy()
    expect(onFinish).toHaveBeenCalledWith(33)
    const review = document.querySelector('.review-item')!
    expect(review.querySelectorAll('.lp-right')).toHaveLength(1)
    expect(review.querySelectorAll('.lp-wrong')).toHaveLength(4)
    expect((within(review as HTMLElement).getAllByRole('textbox')[0] as HTMLInputElement).value).toBe('close hauled')
  })

  it('shows every pin as a Tab stop through its input, in order', async () => {
    const { user } = setup([q()])
    await user.click(screen.getByRole('radio', { name: 'Type the names' }))
    await user.tab() // from the toggle, which has focus after the click
    expect(document.activeElement).toBe(screen.getAllByRole('textbox')[0])
    await user.tab()
    expect(document.activeElement).toBe(screen.getAllByRole('textbox')[1])
  })
})

describe('deck plan and bow-on rig label diagrams (#101, #119)', () => {
  it.each([
    ['deck', labelDeck],
    ['rigfront', labelRigFront],
    ['rig', labelRig],
  ] as const)('%s: draws one numbered pin per name on its own picture', (diagram, gen) => {
    const g = gen()
    setup([{ ...g, source: SECTIONS[0].bank }])
    const pic = screen.getByRole('group', { name: new RegExp(`with ${g.pins.length} numbered pins`) })
    expect(pic.querySelectorAll('.lp')).toHaveLength(g.pins.length)
    expect(g.diagram).toBe(diagram)
    expect(screen.getAllByRole('textbox')).toHaveLength(g.pins.length)
  })
})
