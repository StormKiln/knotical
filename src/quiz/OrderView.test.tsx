// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { QuestionView } from './QuestionView'
import type { Order } from './types'

afterEach(cleanup)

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
})
