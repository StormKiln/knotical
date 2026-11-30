// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import App from '../App'
import { CATEGORIES, INSTRUCTOR_QUESTIONS, inCategory } from '../content/instructorQuestions'
import { INSTRUCTOR_QUESTION_COUNT } from '../content/instructorQuestionCount'

vi.mock('canvas-confetti', () => ({ default: vi.fn() }))

// The app lazy-loads section files (content/load.ts). Load them all up front so no import is still in flight when a
// test ends and the environment tears down (EnvironmentTeardownError on CI).
beforeAll(async () => {
  await Promise.all([
    import('../content/sectionsA'),
    import('../content/sectionsB'),
    import('../content/sectionsC'),
    import('../content/sectionsD'),
    import('../content/sectionsE'),
  ])
  Element.prototype.scrollIntoView = vi.fn()
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
}, 60_000)
afterEach(() => {
  cleanup()
  window.location.hash = ''
})

const linkName = `Questions for the instructor (${INSTRUCTOR_QUESTION_COUNT})`

async function openFromFooter() {
  const user = userEvent.setup()
  render(<App />)
  const link = await screen.findByRole('link', { name: linkName })
  await user.click(link)
  const dialog = await screen.findByRole('dialog', { name: 'Questions for the instructor' }, { timeout: 10_000 })
  return { user, link, dialog }
}

describe('Questions for the instructor window', () => {
  it('opens from the footer with a tab per kind and a count on each', async () => {
    const { dialog } = await openFromFooter()
    const tabs = within(dialog).getAllByRole('tab')
    expect(tabs).toHaveLength(CATEGORIES.length)
    CATEGORIES.forEach((c, i) => expect(tabs[i].textContent).toBe(`${c.tab} (${inCategory(c.id).length})`))
    expect(tabs[0].getAttribute('aria-selected')).toBe('true')
    expect(within(dialog).getByRole('tabpanel')).toBeTruthy()
    expect(dialog.textContent).toMatch(/Until the instructor answers/)
    expect(window.location.hash).toBe('#/?questions')
  })

  it('moves between tabs with the arrow keys, and Home and End', async () => {
    const { user, dialog } = await openFromFooter()
    const tabs = within(dialog).getAllByRole('tab')
    tabs[0].focus()
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(tabs[1])
    expect(tabs[1].getAttribute('aria-selected')).toBe('true')
    expect(within(dialog).getByRole('heading', { level: 3 }).textContent).toBe(CATEGORIES[1].title)
    await user.keyboard('{End}')
    expect(document.activeElement).toBe(tabs[tabs.length - 1])
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(tabs[0])
    await user.keyboard('{ArrowLeft}')
    expect(document.activeElement).toBe(tabs[tabs.length - 1])
  })

  it('closes with Esc and returns focus to the footer link', async () => {
    const { user, link } = await openFromFooter()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(link)
    expect(window.location.hash).toBe('#/')
  })

  it('closes with the Close button and keeps Tab inside the window', async () => {
    const { user, link, dialog } = await openFromFooter()
    const close = within(dialog).getByRole('button', { name: 'Close' })
    close.focus()
    await user.tab({ shift: true })
    expect(dialog.contains(document.activeElement)).toBe(true)
    await user.tab()
    expect(dialog.contains(document.activeElement)).toBe(true)
    await user.click(close)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(link)
  })

  it('opens from a deep link on the tab and entry it names', async () => {
    const target = INSTRUCTOR_QUESTIONS.find(q => q.category === 'exam')!
    window.location.hash = `#/?questions=${target.id}`
    render(<App />)
    const dialog = await screen.findByRole('dialog', { name: 'Questions for the instructor' }, { timeout: 10_000 })
    const selected = within(dialog).getByRole('tab', { selected: true })
    expect(selected.textContent).toContain(CATEGORIES.find(c => c.id === 'exam')!.tab)
    const entry = dialog.querySelector(`#iq-${target.id}`)!
    expect(entry.querySelector('details')!.hasAttribute('open')).toBe(true)
  })

  it('opens from a plain #/?questions link', async () => {
    window.location.hash = '#/?questions'
    render(<App />)
    expect(await screen.findByRole('dialog', { name: 'Questions for the instructor' }, { timeout: 10_000 })).toBeTruthy()
  })

  it('has no axe violations', async () => {
    const { user, dialog } = await openFromFooter()
    const run = async () => {
      const r = await axe.run(dialog, { rules: { 'color-contrast': { enabled: false } } })
      return r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
    }
    expect(await run()).toEqual([])
    // each tab, with an entry open
    for (const tab of within(dialog).getAllByRole('tab')) {
      await user.click(tab)
      dialog.querySelector('details')?.setAttribute('open', '')
      expect(await run()).toEqual([])
    }
  })
})

describe('lesson link', () => {
  it('shows "Open question for the instructor" under an affected lesson and opens the window there', async () => {
    window.location.hash = '#/s/hazards?lesson=compass'
    const user = userEvent.setup()
    render(<App />)
    // Retry both lookups together: under load the lesson can re-render (or still be inert) between them.
    const link = await vi.waitFor(
      () => {
        const lesson = document.getElementById('lesson-compass')!
        const found = within(lesson).getByRole('link', { name: /open questions? for the instructor/i })
        expect(found).toBe(lesson.querySelector('.lesson-question a'))
        return found
      },
      { timeout: 15_000 },
    )
    await user.click(link)
    const dialog = await screen.findByRole('dialog', { name: 'Questions for the instructor' }, { timeout: 10_000 })
    expect(dialog.querySelector('details[open]')).toBeTruthy()
    await user.keyboard('{Escape}')
    // Focus returns after the close animation; under CI load that can take a few frames.
    await vi.waitFor(() => expect(document.activeElement).toBe(link), { timeout: 10_000 })
    expect(window.location.hash).toBe('#/s/hazards?lesson=compass')
  }, 60_000)
})
