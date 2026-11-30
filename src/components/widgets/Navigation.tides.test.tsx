// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import axe from 'axe-core'
import { CurrentExplorer, TideExplorer } from './Navigation'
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
    expect(currentPhase(4 * 60 + 30)).toBe('building') // after the 0347 turn, before the 0619 maximum
    expect(currentPhase(7 * 60)).toBe('easing') // after the 0619 maximum
    expect(currentPhase(9 * 60 + 5)).toBe('slack') // the 0905 turn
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
    expect(screen.getByRole('button', { name: 'Pause' }).getAttribute('aria-pressed')).toBe('true')
    await u.click(screen.getByRole('button', { name: 'Pause' }))
    expect(cancel).toHaveBeenCalled()
    await u.click(screen.getByRole('button', { name: 'Play the day' }))
    cancel.mockClear()
    unmount()
    expect(cancel).toHaveBeenCalled()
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
