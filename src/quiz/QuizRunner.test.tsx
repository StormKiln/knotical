// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QuizRunner } from './QuizRunner'
import { SECTIONS } from '../content'
import type { Question } from './types'

vi.mock('canvas-confetti', () => ({ default: vi.fn() }))

beforeAll(() => {
  // jsdom lacks these
  Element.prototype.scrollIntoView = vi.fn()
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
afterEach(cleanup)

const [A, B] = SECTIONS
const mcq = (prompt: string, over: Partial<Question> = {}): Question => ({ kind: 'mcq', prompt, options: ['right', 'wrong one', 'wrong two'], answer: 0, source: A.bank, ...over }) as Question

function setup(questions: Question[], props: Partial<React.ComponentProps<typeof QuizRunner>> = {}) {
  const onFinish = vi.fn()
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <QuizRunner questions={questions} onFinish={onFinish} onRestart={() => {}} backLabel="Back" onBack={() => {}} {...props} />
    </MemoryRouter>,
  )
  return { user, onFinish }
}

const marks = () => [...document.querySelectorAll('.passage-mark')].map(m => [...m.classList].find(c => ['pending', 'ok', 'no', 'done'].includes(c)))

describe('progress track (issue #9)', () => {
  it('is neutral before anything is answered', () => {
    setup([mcq('Q1'), mcq('Q2'), mcq('Q3')])
    expect(marks()).toEqual(['pending', 'pending', 'pending'])
  })

  it('marks each answered position correct or incorrect, with a glyph as well as a colour', async () => {
    const { user } = setup([mcq('Q1'), mcq('Q2'), mcq('Q3')])
    await user.click(screen.getByRole('radio', { name: /right/ }))
    expect(marks()).toEqual(['ok', 'pending', 'pending'])
    await user.click(screen.getByRole('button', { name: 'Next question' }))
    await screen.findByText('Q2')
    await user.click(screen.getByRole('radio', { name: /wrong one/ }))
    expect(marks()).toEqual(['ok', 'no', 'pending'])
  })

  it('does not reveal right or wrong in deferred-feedback (exam) mode', async () => {
    const { user } = setup([mcq('Q1'), mcq('Q2')], { deferFeedback: true })
    await user.click(screen.getByRole('radio', { name: /wrong one/ }))
    expect(marks()).toEqual(['done', 'pending'])
    expect(screen.queryByText('Why')).toBeNull()
  })
})

describe('feedback (issue #3)', () => {
  it('shows nothing before answering, then the explanation and a lesson link for a miss', async () => {
    const { user } = setup([mcq('Q1', { explain: 'Because reasons.' })])
    expect(screen.queryByText(/Because reasons/)).toBeNull()
    expect(screen.queryByRole('link', { name: /Review this lesson/ })).toBeNull()
    await user.click(screen.getByRole('radio', { name: /wrong one/ }))
    expect(screen.getByText(/Because reasons/)).toBeTruthy()
    const link = screen.getByRole('link', { name: /Review this lesson/ })
    expect(link.getAttribute('href')).toBe(`/s/${A.id}`)
  })

  it('shows the explanation for a correct answer but no review link', async () => {
    const { user } = setup([mcq('Q1', { explain: 'Because reasons.' })])
    await user.click(screen.getByRole('radio', { name: /^right$/ }))
    expect(screen.getByText(/Because reasons/)).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Review this lesson/ })).toBeNull()
  })

  it('shows the lesson title and deep-links when the question names a lesson', async () => {
    const lesson = A.lessons[1] ?? A.lessons[0]
    const { user } = setup([mcq('Q1', { lesson: lesson.id })])
    await user.click(screen.getByRole('radio', { name: /wrong one/ }))
    const link = screen.getByRole('link', { name: /Review this lesson/ })
    expect(link.textContent).toContain(lesson.title)
    expect(link.getAttribute('href')).toBe(`/s/${A.id}?lesson=${lesson.id}`)
  })

  it('has a live region in place before the verdict arrives', () => {
    setup([mcq('Q1')])
    expect(document.querySelector('[role="status"][aria-live="polite"]')).not.toBeNull()
  })
})

describe('results (issue #3)', () => {
  async function finish(qs: Question[], picks: RegExp[]) {
    const { user, onFinish } = setup(qs)
    for (const [i, p] of picks.entries()) {
      await screen.findByText(qs[i].prompt)
      await user.click(screen.getByRole('radio', { name: p }))
      await user.click(screen.getByRole('button', { name: i === qs.length - 1 ? 'See results' : 'Next question' }))
    }
    return { user, onFinish }
  }

  it('groups missed questions by section, with explanations and links, and reports the score', async () => {
    const qs = [mcq('Q-A1', { explain: 'Why A1' }), mcq('Q-B1', { source: B.bank }), mcq('Q-A2'), mcq('Q-B2', { source: B.bank })]
    const { onFinish } = await finish(qs, [/wrong one/, /wrong one/, /^right$/, /^right$/])
    expect(onFinish).toHaveBeenCalledWith(50)
    const reread = document.querySelector('.reread')!
    const chips = within(reread as HTMLElement).getAllByRole('link')
    expect(chips.map(c => c.getAttribute('href'))).toEqual([`/s/${A.id}`, `/s/${B.id}`])
    expect(chips[0].textContent).toContain(A.title)
    expect(chips[0].textContent).toContain('1 missed')
    const groups = [...document.querySelectorAll('.review-group')]
    expect(groups.map(g => g.querySelector('h3')?.textContent)).toEqual([A.title, B.title])
    expect(groups[0].textContent).toContain('Q-A1')
    expect(groups[0].textContent).toContain('Why A1')
    expect(groups[0].textContent).not.toContain('Q-B1')
    expect(within(groups[1] as HTMLElement).getByRole('link', { name: /Review this lesson/ }).getAttribute('href')).toBe(`/s/${B.id}`)
  })

  it('moves focus to the results heading, described by the score, and gives the review lists headings', async () => {
    await finish([mcq('Q1'), mcq('Q2')], [/^right$/, /wrong one/])
    const h = screen.getByRole('heading', { level: 2, name: 'Keep practising' })
    expect(document.activeElement).toBe(h)
    expect(document.getElementById(h.getAttribute('aria-describedby')!)!.textContent).toContain('1 of 2 correct')
    expect(screen.getByRole('heading', { level: 3, name: 'Review what you missed' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 3, name: 'Reread these lessons' })).toBeTruthy()
  })

  it('omits the review block when nothing was missed', async () => {
    await finish([mcq('Q1')], [/^right$/])
    expect(screen.getByText('Passed')).toBeTruthy()
    expect(document.querySelector('.review')).toBeNull()
  })
})

describe('focus and state between questions', () => {
  it('leaves focus alone on the first question unless asked (a fresh exam start asks)', () => {
    setup([mcq('First question')])
    expect(document.activeElement).toBe(document.body)
    cleanup()
    setup([mcq('First question')], { focusFirst: true })
    expect(document.activeElement).toBe(screen.getByText('First question'))
  })

  it('moves focus to the new question and starts it fresh', async () => {
    const { user } = setup([mcq('First question'), mcq('Second question')])
    await user.click(screen.getByRole('radio', { name: /wrong one/ }))
    await user.click(screen.getByRole('button', { name: 'Next question' }))
    const prompt = await screen.findByText('Second question')
    await vi.waitFor(() => expect(document.activeElement).toBe(prompt))
    for (const r of screen.getAllByRole('radio')) {
      expect(r.getAttribute('aria-checked')).toBe('false')
      expect((r as HTMLButtonElement).disabled).toBe(false)
    }
    expect(screen.queryByText('Not quite.')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Next question' })).toBeNull()
  })

  it('moves focus to Next after answering, so Enter continues', async () => {
    const { user } = setup([mcq('Q1'), mcq('Q2')])
    await user.click(screen.getByRole('radio', { name: /right/ }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next question' }))
  })

  it('keeps the first answer if a second click lands before the card locks', () => {
    const { onFinish } = setup([mcq('Q1')])
    const [right, wrong] = [screen.getByRole('radio', { name: /^right$/ }), screen.getByRole('radio', { name: /wrong one/ })]
    // both clicks land inside one batch, so React cannot re-render (and disable the options) in between:
    // only the guard in answer() can keep the first answer
    act(() => {
      fireEvent.click(wrong)
      fireEvent.click(right)
    })
    fireEvent.click(screen.getByRole('button', { name: 'See results' }))
    expect(onFinish).toHaveBeenCalledWith(0)
  })
})

describe('keyboard operation', () => {
  const order: Question = { kind: 'order', prompt: 'Order these', items: ['one', 'two', 'three'], source: A.bank }

  it('reorders with the arrow buttons from the keyboard and keeps focus on the moved item', async () => {
    const { user } = setup([order])
    const texts = () => [...document.querySelectorAll('.order-text')].map(e => e.textContent)
    // find the item that is not already first and walk it to the top using only the keyboard
    const start = texts()
    const target = start[start.length - 1]!
    const up = () => screen.getByRole('button', { name: `Move “${target}” up` }) as HTMLButtonElement
    up().focus()
    for (let n = 0; n < 5 && texts()[0] !== target; n++) {
      await user.keyboard('{Enter}')
      await vi.waitFor(() => expect(document.activeElement).not.toBe(document.body))
    }
    expect(texts()[0]).toBe(target)
    expect(document.activeElement?.getAttribute('data-item')).toBe(target)
    expect(document.querySelector('[role="status"]')).not.toBeNull()
  })

  it('names the item in every arrow button', () => {
    setup([order])
    for (const t of order.items) {
      expect(screen.getByRole('button', { name: `Move “${t}” up` })).toBeTruthy()
      expect(screen.getByRole('button', { name: `Move “${t}” down` })).toBeTruthy()
    }
  })

  it('checks a correctly ordered list', async () => {
    const { user } = setup([{ ...order, items: ['a', 'b'] }])
    const texts = () => [...document.querySelectorAll('.order-text')].map(e => e.textContent)
    if (texts()[0] !== 'a') await user.click(screen.getByRole('button', { name: 'Move “a” up' }))
    await user.click(screen.getByRole('button', { name: 'Check order' }))
    expect(screen.getByText(/Right on|Nailed|Spot on|Correct|That’s it|Well sailed/)).toBeTruthy()
  })

  it('completes a matching question using only buttons', async () => {
    const q: Question = { kind: 'match', prompt: 'Match', pairs: [['L1', 'R1'], ['L2', 'R2']], source: A.bank }
    const { user } = setup([q])
    const check = screen.getByRole('button', { name: 'Check answer' }) as HTMLButtonElement
    expect(check.disabled).toBe(true)
    for (const [l, r] of [['L1', 'R1'], ['L2', 'R2']]) {
      const left = screen.getByRole('button', { name: l })
      await user.click(left)
      expect(left.getAttribute('aria-pressed')).toBe('true')
      await user.click(screen.getByRole('button', { name: r }))
    }
    expect(check.disabled).toBe(false)
    await user.click(check)
    expect(screen.getAllByRole('status').some(e => /\w/.test(e.textContent ?? ''))).toBe(true)
    expect(document.querySelector('.feedback.ok')).not.toBeNull()
  })

  it('answers a hotspot question from a list when the diagram is not usable', async () => {
    const q: Question = { kind: 'hotspot', prompt: 'Tap the bow', target: 'bow', source: A.bank }
    const { user } = setup([q])
    const select = screen.getByLabelText(/Choose from the list/)
    const go = screen.getByRole('button', { name: 'Check answer' }) as HTMLButtonElement
    expect(go.disabled).toBe(true)
    await user.selectOptions(select, 'bow')
    await user.click(go)
    expect(document.querySelector('.feedback.ok')).not.toBeNull()
  })

  it('submits a fill answer with Enter', async () => {
    const q: Question = { kind: 'fill', prompt: 'Name it', accept: ['bow'], source: A.bank }
    const { user } = setup([q])
    await user.type(screen.getByLabelText('Your answer'), 'The Bow.{Enter}')
    expect(document.querySelector('.feedback.ok')).not.toBeNull()
  })
})

describe('reduced motion', () => {
  it('still renders the feedback in full when the user prefers reduced motion', async () => {
    const mm = vi.spyOn(window, 'matchMedia').mockImplementation(q => ({ matches: /reduce/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }) as MediaQueryList)
    const { user } = setup([mcq('Q1', { explain: 'Because.' })])
    await user.click(screen.getByRole('radio', { name: /wrong one/ }))
    expect(screen.getByText(/Because/)).toBeTruthy()
    mm.mockRestore()
  })
})

describe('retry the ones I missed (issue #35)', () => {
  /** two fixed questions, plus a generator whose wording changes every call */
  let n = 0
  const gen = () => mcq(`Generated ${++n}`)
  const miss = async (user: ReturnType<typeof userEvent.setup>, prompt: RegExp | string) => {
    await screen.findByText(prompt)
    await user.click(screen.getByRole('radio', { name: /wrong one/ }))
    await user.click(screen.getByRole('button', { name: /Next question|See results/ }))
  }

  it('offers a retry with the count only when something was missed', async () => {
    const { user } = setup([mcq('Q1')])
    await user.click(screen.getByRole('radio', { name: /^right$/ }))
    await user.click(screen.getByRole('button', { name: 'See results' }))
    expect(screen.queryByRole('button', { name: /Retry the/ })).toBeNull()
  })

  it('retries exactly the missed questions, re-rolls generators, and leaves the recorded score alone', async () => {
    const first = gen()
    const q1: Question = { ...first, origin: gen }
    const q2: Question = { ...mcq('Fixed one'), origin: mcq('Fixed one') }
    const q3 = mcq('Got this')
    const { user, onFinish } = setup([q1, q2, q3])
    await miss(user, first.prompt)
    await miss(user, 'Fixed one')
    await screen.findByText('Got this')
    await user.click(screen.getByRole('radio', { name: /^right$/ }))
    await user.click(screen.getByRole('button', { name: 'See results' }))
    expect(onFinish).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: 'Retry the 2 I missed' }))
    expect(screen.getByText(/Practice round/)).toBeTruthy()
    // the generator question is a new scenario, not the same text
    expect(screen.queryByText(first.prompt)).toBeNull()
    expect(screen.getByText(/Generated \d+/).textContent).not.toBe(first.prompt)
    await user.click(screen.getByRole('radio', { name: /^right$/ }))
    await user.click(screen.getByRole('button', { name: 'Next question' }))
    await screen.findByText('Fixed one')
    await user.click(screen.getByRole('radio', { name: /^right$/ }))
    await user.click(screen.getByRole('button', { name: 'See results' }))
    expect(screen.getByText('All fixed')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Retry the/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'New quiz, fresh questions' })).toBeTruthy()
    expect(onFinish).toHaveBeenCalledTimes(1) // practice never records a score
  })

  it('keeps offering a retry until every miss is fixed', async () => {
    const { user } = setup([mcq('Only one')])
    await miss(user, 'Only one')
    await user.click(screen.getByRole('button', { name: 'Retry the 1 I missed' }))
    await miss(user, 'Only one')
    expect(screen.getByRole('button', { name: 'Retry the 1 I missed' })).toBeTruthy()
  })
})

describe('keyboard: radio options and matching (issues #58, #59)', () => {
  it('makes one option a Tab stop and moves focus with the arrow keys without answering', async () => {
    const { user } = setup([mcq('Q1')])
    const radios = screen.getAllByRole('radio')
    expect(radios.map(r => r.getAttribute('tabindex'))).toEqual(['0', '-1', '-1'])
    radios[0].focus()
    await user.keyboard('{ArrowDown}')
    expect(document.activeElement).toBe(radios[1])
    expect(radios.map(r => r.getAttribute('tabindex'))).toEqual(['-1', '0', '-1'])
    await user.keyboard('{ArrowUp}{ArrowUp}')
    expect(document.activeElement).toBe(radios[2]) // wraps
    await user.keyboard('{Home}')
    expect(document.activeElement).toBe(radios[0])
    expect(radios.every(r => r.getAttribute('aria-checked') === 'false')).toBe(true)
    expect(screen.queryByText('Not quite.')).toBeNull()
  })

  it('exposes which items are paired, and announces pairing and unpairing', async () => {
    const q: Question = { kind: 'match', prompt: 'Match', pairs: [['L1', 'R1'], ['L2', 'R2']], source: A.bank }
    const { user } = setup([q])
    await user.click(screen.getByRole('button', { name: 'R1' }))
    expect(document.querySelector('p.sr-only[role="status"]')!.textContent).toMatch(/left first/)
    await user.click(screen.getByRole('button', { name: 'L1' }))
    await user.click(screen.getByRole('button', { name: 'R1' }))
    expect(screen.getByRole('button', { name: /L1, matched with R1/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /R1, matched with L1/ })).toBeTruthy()
    expect(document.querySelector('p.sr-only[role="status"]')!.textContent).toBe('L1 matched with R1.')
    await user.click(screen.getByRole('button', { name: /R1, matched with L1/ }))
    expect(document.querySelector('p.sr-only[role="status"]')!.textContent).toMatch(/no longer matched/)
    expect(screen.queryByRole('button', { name: /matched with/ })).toBeNull()
  })
})

describe('right and wrong are not colour only (#302)', () => {
  it('marks the right option ✓ and a wrong pick ✗, and says the answer to a screen reader', async () => {
    const { user } = setup([mcq('Q1')])
    await user.click(screen.getByRole('radio', { name: /wrong one/ }))
    const [right, wrong, other] = screen.getAllByRole('radio')
    expect(right.querySelector('.opt-key')!.textContent).toBe('✓')
    expect(right.textContent).toContain('correct answer')
    expect(wrong.querySelector('.opt-key')!.textContent).toBe('✗')
    expect(wrong.textContent).toContain('your answer, wrong')
    expect(other.querySelector('.opt-key')!.textContent).toBe('C')
    const status = document.querySelector('[role="status"][aria-live="polite"]')!
    expect(status.querySelector('.sr-only')!.textContent).toBe('Answer: right')
  })

  it('keeps letters and says nothing extra when the pick was right', async () => {
    const { user } = setup([mcq('Q1')])
    await user.click(screen.getByRole('radio', { name: /^right$/ }))
    expect(screen.getAllByRole('radio')[0].textContent).toContain('your answer, correct')
    expect(document.querySelector('[role="status"][aria-live="polite"] .sr-only')).toBeNull()
  })

  it('labels revealed multi-select options', async () => {
    const q: Question = { kind: 'multi', prompt: 'Pick', options: ['a', 'b', 'c'], answers: [0, 1], source: A.bank }
    const { user } = setup([q])
    await user.click(screen.getByRole('checkbox', { name: 'a' }))
    await user.click(screen.getByRole('checkbox', { name: 'c' }))
    await user.click(screen.getByRole('button', { name: 'Check answer' }))
    expect([...document.querySelectorAll('.opt-verdict')].map(v => v.textContent)).toEqual(['Right', 'Also right', 'Wrong'])
  })

  it('ticks right matches and crosses wrong ones', async () => {
    const q: Question = { kind: 'match', prompt: 'Match', pairs: [['L1', 'R1'], ['L2', 'R2'], ['L3', 'R3']], source: A.bank }
    const { user } = setup([q])
    for (const [l, r] of [['L1', 'R1'], ['L2', 'R3'], ['L3', 'R2']]) {
      await user.click(screen.getByRole('button', { name: l }))
      await user.click(screen.getByRole('button', { name: r }))
    }
    await user.click(screen.getByRole('button', { name: 'Check answer' }))
    expect(screen.getByRole('button', { name: /L1, matched with R1.*, right/ }).querySelector('.match-mark')).not.toBeNull()
    expect(screen.getByRole('button', { name: /L2, matched with R3, wrong\. Answer:\s*→ R2/ })).toBeTruthy()
  })
})

describe('scroll position (#284)', () => {
  it('opens the results at their top, not wherever the last question left the page', async () => {
    const spy = vi.mocked(Element.prototype.scrollIntoView)
    const { user } = setup([mcq('Q1'), mcq('Q2')])
    await user.click(screen.getByRole('radio', { name: /^right$/ }))
    await user.click(screen.getByRole('button', { name: 'Next question' }))
    await screen.findByText('Q2')
    expect(spy.mock.lastCall![0]).toMatchObject({ block: 'nearest' })
    await user.click(screen.getByRole('radio', { name: /wrong one/ }))
    await user.click(screen.getByRole('button', { name: 'See results' }))
    await screen.findByText(/Keep practising/)
    expect(spy.mock.instances.at(-1)).toBe(document.querySelector('.results'))
    expect(spy.mock.lastCall![0]).toMatchObject({ block: 'start' })
  })

  it('brings the runner top back into view when it has scrolled above the viewport', async () => {
    const spy = vi.mocked(Element.prototype.scrollIntoView)
    const { user } = setup([mcq('Q1'), mcq('Q2')])
    await user.click(screen.getByRole('radio', { name: /^right$/ }))
    const runner = document.querySelector('.runner')!
    runner.getBoundingClientRect = () => ({ top: -400 }) as DOMRect
    await user.click(screen.getByRole('button', { name: 'Next question' }))
    await screen.findByText('Q2')
    expect(spy.mock.lastCall![0]).toMatchObject({ block: 'start' })
  })
})
