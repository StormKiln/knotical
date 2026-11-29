// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { SECTIONS } from '../content'
import { FRAMES } from '../visuals/tackGybe'
import { STEPS, WEIGH } from '../visuals/AnchorFrameView'
import { KNOT_DRAWINGS } from '../visuals/knotShapes'
import { QuestionView } from './QuestionView'
import { SequenceReveal } from './SequenceReveal'
import type { Order } from './types'

afterEach(cleanup)

const framed = (): Order[] => SECTIONS.flatMap(s => s.bank.items).filter((q): q is Order => typeof q !== 'function' && q.kind === 'order' && !!q.frames)

describe('order questions with step frames (#387)', () => {
  it('has a frame for every row, each one a real frame', () => {
    const qs = framed()
    expect(qs.length).toBeGreaterThanOrEqual(8)
    expect(qs.filter(q => q.frames!.some(f => f.type === 'anchorseq'))).toHaveLength(3)
    for (const q of qs) {
      expect(q.frames, q.prompt).toHaveLength(q.items.length)
      for (const f of q.frames!) {
        if (f.type === 'tackgybe') expect(f.frame).toBeLessThan(FRAMES[f.mode].length)
        if (f.type === 'anchorseq') expect(f.frame).toBeLessThan((f.phase === 'set' ? STEPS : WEIGH).length)
        if (f.type === 'knot') expect(f.step).toBeLessThan(KNOT_DRAWINGS[f.id].steps.length)
      }
    }
  })

  it('shows the stepper only once the answer is revealed', () => {
    const q = framed()[0]
    const { container, rerender } = render(<QuestionView q={q} locked={false} reveal={false} onAnswer={() => {}} />)
    expect(container.querySelector('.seq-reveal')).toBeNull()
    rerender(<QuestionView q={q} locked reveal onAnswer={() => {}} />)
    expect(container.querySelector('.seq-reveal')).not.toBeNull()
  })

  it('steps Back and Next, highlighting the row shown and announcing it', () => {
    const q = framed()[0]
    const { container } = render(<SequenceReveal items={q.items} frames={q.frames!} />)
    const on = () => container.querySelector('.seq-steps li.on')?.textContent
    expect(on()).toBe(q.items[0])
    expect((screen.getByRole('button', { name: 'Back' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(on()).toBe(q.items[1])
    expect(screen.getByRole('status').textContent).toContain(q.items[1])
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(on()).toBe(q.items[0])
  })

  it('Play advances a frame a second, stops at the end, and can be paused', () => {
    vi.useFakeTimers()
    const q = framed()[0]
    const { container } = render(<SequenceReveal items={q.items} frames={q.frames!} />)
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
    act(() => vi.advanceTimersByTime(1000))
    expect(container.querySelector('.seq-steps li.on')?.textContent).toBe(q.items[1])
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    act(() => vi.advanceTimersByTime(5000))
    expect(container.querySelector('.seq-steps li.on')?.textContent).toBe(q.items[1])
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    for (let k = 0; k <= q.items.length; k++) act(() => vi.advanceTimersByTime(1000))
    expect(container.querySelector('.seq-steps li.on')?.textContent).toBe(q.items[q.items.length - 1])
    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy() // stopped by itself at the end
    vi.useRealTimers()
  })
})
