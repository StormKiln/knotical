// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { QuestionView } from './QuestionView'
import type { Order } from './types'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

/** jsdom has no layout: give each row a 40px box stacked in DOM order so dnd-kit can tell which row is above which. */
function stackRows() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const rows = [...(this.closest('.order-list')?.children ?? this.querySelectorAll(':scope > .order-item'))]
    const i = this.classList.contains('order-item') ? rows.indexOf(this) : 0
    return { x: 0, y: i * 50, left: 0, top: i * 50, width: 300, height: 40, right: 300, bottom: i * 50 + 40, toJSON: () => ({}) }
  })
}
const texts = (c: HTMLElement) => [...c.querySelectorAll('.order-text')].map(e => e.textContent)
/** What a screen reader hears: every live region with something in it. There must be only one (#434). */
const said = () => {
  const spoken = [...document.querySelectorAll('[role=status], [aria-live]')].map(e => e.textContent ?? '').filter(Boolean)
  expect(spoken.length).toBeLessThanOrEqual(1)
  return spoken[0] ?? ''
}
const rowTexts = (c: HTMLElement) => [...c.querySelectorAll('.order-item')].map(e => e.querySelector('.order-text')?.textContent ?? '')

const q: Order = { kind: 'order', prompt: 'Order these', items: ['one', 'two', 'three', 'four'] }

describe('order questions', () => {
  it('drags only from the grip, so a swipe over the text can scroll the page (#282)', () => {
    const { container } = render(<QuestionView q={q} locked={false} reveal={false} onAnswer={() => {}} />)
    const items = [...container.querySelectorAll('.order-item')]
    expect(items).toHaveLength(4)
    for (const it of items) {
      // framer only puts an inline touch-action on items it listens to directly
      expect((it as HTMLElement).style.touchAction).toBe('')
      expect(it.querySelector('.order-grip .order-n')).not.toBeNull()
    }
  })

  it('marks each row with ✓/✗ and says where a wrong one belongs (#302)', () => {
    const onAnswer = vi.fn()
    const { container, getByText, rerender } = render(<QuestionView q={q} locked={false} reveal={false} onAnswer={onAnswer} />)
    fireEvent.click(getByText('Check order'))
    const shown = onAnswer.mock.calls[0][0].given.split(' → ') as string[]
    rerender(<QuestionView q={q} locked reveal onAnswer={onAnswer} />)
    const rows = [...container.querySelectorAll('.order-item')]
    rows.forEach((row, i) => {
      const right = shown[i] === q.items[i]
      expect(row.querySelector('.order-mark')?.textContent).toBe(right ? '✓' : '✗')
      expect(row.querySelector('.order-text')?.textContent).toContain(right ? 'correct position' : `wrong position, should be number ${q.items.indexOf(shown[i]) + 1}`)
    })
  })

  it('has no axe violations, unmarked and marked', async () => {
    const { container, getByText, rerender } = render(<QuestionView q={q} locked={false} reveal={false} onAnswer={() => {}} />)
    const run = async () => (await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)
    expect(await run()).toEqual([])
    fireEvent.click(getByText('Check order'))
    rerender(<QuestionView q={q} locked reveal onAnswer={() => {}} />)
    expect(await run()).toEqual([])
  })

  it('gives each grip a name and position, and only while the question is open', () => {
    const { container, rerender } = render(<QuestionView q={q} locked={false} reveal={false} onAnswer={() => {}} />)
    const grips = [...container.querySelectorAll<HTMLElement>('.order-grip')]
    expect(grips).toHaveLength(4)
    grips.forEach((g, i) => {
      expect(g.getAttribute('role')).toBe('button')
      expect(g.getAttribute('tabindex')).toBe('0')
      expect(g.getAttribute('aria-label')).toMatch(new RegExp(`^Reorder “.+”, position ${i + 1} of 4$`))
    })
    rerender(<QuestionView q={q} locked reveal={false} onAnswer={() => {}} />)
    for (const g of container.querySelectorAll('.order-grip')) {
      expect(g.getAttribute('role')).toBeNull()
      expect(g.getAttribute('tabindex')).toBeNull()
    }
  })

  it('sorts from the keyboard: space picks up, arrows move, space drops, and it is announced (#434)', async () => {
    stackRows()
    const user = userEvent.setup()
    const { container } = render(<QuestionView q={q} locked={false} reveal={false} onAnswer={() => {}} />)
    const before = rowTexts(container)
    const moved = before[0]
    const grip = container.querySelector<HTMLElement>('.order-grip')!
    grip.focus()
    await user.keyboard(' ')
    await vi.waitFor(() => expect(said()).toContain(`Picked up “${moved}”, now position 1 of 4`), { timeout: 5000 })
    await user.keyboard('{ArrowDown}')
    await vi.waitFor(() => expect(said()).toBe(`“${moved}” is over position 2 of 4.`), { timeout: 5000 })
    // back up and down again: each step is said, not only the first visit to a place
    await user.keyboard('{ArrowUp}')
    await vi.waitFor(() => expect(said()).toBe(`“${moved}” is back at position 1 of 4.`), { timeout: 5000 })
    await user.keyboard('{ArrowDown}')
    await vi.waitFor(() => expect(said()).toBe(`“${moved}” is over position 2 of 4.`), { timeout: 5000 })
    await user.keyboard(' ')
    await vi.waitFor(() => expect(rowTexts(container)).toEqual([before[1], moved, before[2], before[3]]), { timeout: 5000 })
    expect(said()).toBe(`“${moved}” dropped at position 2 of 4.`)
    // the handle keeps focus, so the next move can start straight away
    expect(document.activeElement?.getAttribute('aria-label')).toBe(`Reorder “${moved}”, position 2 of 4`)
  })

  it('escape cancels a keyboard move and leaves the order alone (#434)', async () => {
    stackRows()
    const user = userEvent.setup()
    const { container } = render(<QuestionView q={q} locked={false} reveal={false} onAnswer={() => {}} />)
    const before = rowTexts(container)
    container.querySelector<HTMLElement>('.order-grip')!.focus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowDown}')
    await user.keyboard('{Escape}')
    await vi.waitFor(() => expect(said()).toContain('Move cancelled'), { timeout: 5000 })
    expect(rowTexts(container)).toEqual(before)
  })

  it('the arrow buttons still reorder, and an answer submits the keyboard order', async () => {
    const user = userEvent.setup()
    const onAnswer = vi.fn()
    const { container, getByText } = render(<QuestionView q={q} locked={false} reveal={false} onAnswer={onAnswer} />)
    const before = rowTexts(container)
    await user.click(screen.getByRole('button', { name: `Move “${before[0]}” down` }))
    expect(rowTexts(container)).toEqual([before[1], before[0], before[2], before[3]])
    expect(said()).toBe(`${before[0]} moved to position 2 of 4`)
    await user.click(getByText('Check order'))
    expect(onAnswer.mock.calls[0][0].given).toBe(rowTexts(container).join(' → '))
    expect(texts(container)).toHaveLength(4)
  })
})
