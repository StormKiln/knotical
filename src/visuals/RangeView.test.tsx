// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ChannelChart } from './Channel'
import { RangeView } from './RangeView'
import { RangeExplorer } from '../components/widgets/Navigation'
import { sectionById } from '../content'
import { rangeView } from './range'
import type { Question } from '../quiz/types'

vi.mock('framer-motion', async orig => ({ ...(await orig<typeof import('framer-motion')>()), useReducedMotion: () => true }))
afterEach(cleanup)

describe('ChannelChart symbols and leading line (#238)', () => {
  it('draws the existing pictures by default, with no leading line or chart symbols', () => {
    const { container } = render(<ChannelChart spec={{ bif: 'RGR', routes: ['left', 'right', 'outside'] }} />)
    expect(container.querySelector('.channel-range')).toBeNull()
    expect(container.querySelector('clipPath')).toBeNull()
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Chart of a channel entrance with a RGR bifurcation buoy and 3 routes')
  })
  it('draws chart symbols, the leading line and the boat when asked', () => {
    const { container } = render(<ChannelChart spec={{ bif: 'GRG', routes: [], range: { offset: -20 }, symbols: 'chart' }} />)
    expect(container.querySelector('.channel-range')).not.toBeNull()
    expect(container.querySelectorAll('clipPath').length).toBe(6)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/Paper chart .* 20 metres left of it/)
  })
})

describe('RangeView and the explorer (#238)', () => {
  it('describes where the rear mark appears', () => {
    render(<RangeView offset={-20} />)
    expect(screen.getByRole('img').getAttribute('aria-label')).toMatch(/rear mark appears to the left of the front/)
  })
  it('moves both views with the slider and gives the steering advice', () => {
    render(<RangeExplorer />)
    const slider = screen.getByRole('slider')
    fireEvent.change(slider, { target: { value: '40' } })
    expect(slider.getAttribute('aria-valuetext')).toBe('40 m right of the line')
    expect(screen.getByText(/40 m right of the line: steer left/)).toBeTruthy()
    fireEvent.change(slider, { target: { value: '0' } })
    expect(screen.getByText(/On the range: hold your course/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Night: lights' }))
    expect(screen.getAllByRole('img').some(i => /at night/.test(i.getAttribute('aria-label') ?? ''))).toBe(true)
  })
  it('the range generators key the answer the geometry gives', () => {
    const gens = sectionById('buoys')!.bank.items.filter((i): i is () => Question => typeof i === 'function')
    let seen = 0
    for (let n = 0; n < 200; n++)
      for (const g of gens) {
        const q = g()
        if (q.kind !== 'mcq') continue
        if (q.visual?.type === 'range') {
          seen++
          const want = { left: 'Steer left', right: 'Steer right', hold: 'Hold your course' }[rangeView(q.visual.offset).steer]
          expect(q.options[q.answer]).toBe(want)
          expect(q.lesson).toBe('ranges')
        }
        if (q.visual?.type === 'channel' && q.visual.channel.range) {
          seen++
          const v = rangeView(q.visual.channel.range.offset)
          expect(q.options[q.answer]).toMatch(v.steer === 'hold' ? /hold/ : new RegExp(`steer ${v.steer}$`))
        }
      }
    expect(seen).toBeGreaterThan(0)
  })
})
