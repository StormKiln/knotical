// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { CurrentExplorer, TideExplorer } from './Navigation'
import { TimePlayer } from './TimePlayer'
import { setMotionPaused } from '../../lib/motion'
import { advanceTime, currentPhase, DAY_END, PLAY_MIN_PER_SEC, stepHours, tideTrend } from '../../visuals/tides'

afterEach(() => {
  cleanup()
  setMotionPaused(false)
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('time scrubber logic (#428)', () => {
  it('advances at the fixed rate and stops at the end of the day', () => {
    expect(advanceTime(0, 1)).toEqual({ time: PLAY_MIN_PER_SEC, done: false })
    expect(advanceTime(1400, 5)).toEqual({ time: DAY_END, done: true })
  })
  it('steps whole hours inside the day', () => {
    expect(stepHours(30, -1)).toBe(0)
    expect(stepHours(600, 1)).toBe(660)
    expect(stepHours(1400, 1)).toBe(DAY_END)
  })
  it('reads the trend from the tables', () => {
    expect(tideTrend(5 * 60)).toBe('rising') // between the 0249 low and 0712 high
    expect(tideTrend(10 * 60)).toBe('falling') // between the 0712 high and 1409 low
    expect(tideTrend(7 * 60 + 12)).toBe('high water') // the 0712 high: neither rising nor falling
    expect(tideTrend(14 * 60 + 9)).toBe('low water') // the 1409 low
    expect(tideTrend(14 * 60 + 12)).toBe('rising') // just after it
    expect(currentPhase(6 * 60 + 10)).toBe('building') // just before the 0619 maximum
    expect(currentPhase(9 * 60 + 20)).toBe('building') // the ebb, just after the 0905 turn
    expect(currentPhase(8 * 60 + 50)).toBe('easing') // the flood, just before the 0905 turn
    expect(currentPhase(4 * 60 + 30)).toBe('building') // after the 0347 turn, before the 0619 maximum
    expect(currentPhase(7 * 60)).toBe('easing') // after the 0619 maximum
    expect(currentPhase(9 * 60 + 5)).toBe('slack') // the 0905 turn
  })
  it('reads a maximum at the table’s maximum times, and building right up to them', () => {
    for (const t of [6 * 60 + 19, 12 * 60 + 42, 19 * 60 + 11]) {
      expect(currentPhase(t)).toBe('max')
      expect(currentPhase(t - 4)).not.toBe('easing') // still building in the last minutes before the maximum
      expect(currentPhase(t - 4)).not.toBe('slack')
      expect(currentPhase(t + 4)).toBe('easing')
    }
    expect(currentPhase(6 * 60 + 14)).toBe('building')
  })
})

describe('TideExplorer and CurrentExplorer scrubber', () => {
  let frame: (t: number) => void = () => {}
  let pending = 0
  beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (cb: (t: number) => void) => {
      frame = cb
      return ++pending
    })
    vi.stubGlobal('cancelAnimationFrame', () => {
      frame = () => {}
    })
  })
  const slider = (name: RegExp) => screen.getByRole('slider', { name }) as HTMLInputElement

  it('steps an hour at a time', async () => {
    const u = userEvent.setup()
    render(<TideExplorer />)
    const before = +slider(/tide explorer/).value
    await u.click(screen.getByRole('button', { name: 'Forward 1 hour' }))
    expect(+slider(/tide explorer/).value).toBe(before + 60)
    await u.click(screen.getByRole('button', { name: 'Back 1 hour' }))
    expect(+slider(/tide explorer/).value).toBe(before)
  })

  it('plays the day forward, then stops at the end and offers to play again', async () => {
    const u = userEvent.setup()
    render(<CurrentExplorer />)
    const before = +slider(/current explorer/).value
    await u.click(screen.getByRole('button', { name: 'Play the day' }))
    act(() => frame(1000))
    act(() => frame(2000)) // one second later
    expect(+slider(/current explorer/).value).toBe(before + PLAY_MIN_PER_SEC)
    act(() => frame(60_000))
    expect(+slider(/current explorer/).value).toBe(DAY_END)
    expect(screen.getByRole('button', { name: 'Play again' })).toBeTruthy()
  })

  it('pauses on request and stops its frame loop when unmounted', async () => {
    const u = userEvent.setup()
    const cancel = vi.fn()
    vi.stubGlobal('cancelAnimationFrame', cancel)
    const { unmount } = render(<TideExplorer />)
    await u.click(screen.getByRole('button', { name: 'Play the day' }))
    await u.click(screen.getByRole('button', { name: 'Pause' }))
    expect(cancel).toHaveBeenCalled()
    await u.click(screen.getByRole('button', { name: 'Play the day' }))
    cancel.mockClear()
    unmount()
    expect(cancel).toHaveBeenCalled()
  })

  it('stops playing when the student drags the slider', async () => {
    const u = userEvent.setup()
    render(<TideExplorer />)
    await u.click(screen.getByRole('button', { name: 'Play the day' }))
    act(() => frame(1000))
    act(() => frame(2000))
    const s = slider(/tide explorer/)
    act(() => {
      fireEvent.change(s, { target: { value: '300' } })
    })
    act(() => frame(3000))
    expect(+s.value).toBe(300)
    expect(screen.getByRole('button', { name: 'Play the day' })).toBeTruthy()
  })

  it('plays on from a time picked on the graph, which can fall between whole minutes', async () => {
    const u = userEvent.setup()
    const onTime = vi.fn()
    render(<TimePlayer time={600.4} onTime={onTime} what="tide explorer" />)
    await u.click(screen.getByRole('button', { name: 'Play the day' }))
    act(() => frame(1000))
    act(() => frame(2000))
    expect(onTime).toHaveBeenCalled()
    expect(onTime.mock.calls.at(-1)![0]).toBe(Math.round(600.4 + PLAY_MIN_PER_SEC))
  })

  it('says the current is at its maximum at the table’s 0619 maximum', () => {
    render(<CurrentExplorer />)
    const s = slider(/current explorer/)
    act(() => {
      fireEvent.change(s, { target: { value: String(6 * 60 + 19) } })
    })
    expect(screen.getByText(/Flood current, about 8\.0 knots, setting 090° true, at its maximum/)).toBeTruthy()
  })

  it('offers no autoplay when animations are paused site-wide', () => {
    setMotionPaused(true)
    render(<TideExplorer />)
    expect(screen.queryByRole('button', { name: /Play/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Forward 1 hour' })).toBeTruthy()
    expect(screen.getByText(/step through the day/)).toBeTruthy()
  })

  it('has no axe violations', async () => {
    const { container } = render(
      <>
        <TideExplorer />
        <CurrentExplorer />
      </>,
    )
    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } })
    expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([])
  })
})
