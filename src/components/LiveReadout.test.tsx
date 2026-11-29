// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { CLEAR_MS, LiveReadout, SETTLE_MS } from './LiveReadout'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!

describe('LiveReadout', () => {
  it('shows the text at once but only announces it after the value settles, once', () => {
    const { container, rerender } = render(<LiveReadout className="r">Wind 0</LiveReadout>)
    expect(container.querySelector('.r')!.getAttribute('aria-live')).toBeNull()
    expect(live(container).textContent).toBe('')
    for (let i = 1; i <= 5; i++) {
      rerender(<LiveReadout className="r">Wind {i}</LiveReadout>)
      act(() => vi.advanceTimersByTime(150))
      expect(live(container).textContent).toBe('')
    }
    expect(container.textContent).toContain('Wind 5')
    act(() => vi.advanceTimersByTime(SETTLE_MS))
    expect(live(container).textContent).toBe('Wind 5')
    act(() => vi.advanceTimersByTime(CLEAR_MS))
    expect(live(container).textContent).toBe('')
  })

  it('announces nothing on first render or on a re-render with the same text', () => {
    const { container, rerender } = render(<LiveReadout>Same</LiveReadout>)
    rerender(<LiveReadout>Same</LiveReadout>)
    act(() => vi.advanceTimersByTime(SETTLE_MS * 2))
    expect(live(container).textContent).toBe('')
  })

  it('renders as a paragraph when asked', () => {
    const { container } = render(<LiveReadout as="p">x</LiveReadout>)
    expect(container.firstElementChild!.tagName).toBe('P')
  })
})
