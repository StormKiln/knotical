// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useOnScreen, usePhase, useOffScreen, OffScreen, setMotionPaused, useReducedMotion } from './motion'
import { MotionToggle } from '../components/MotionToggle'

type Cb = (entries: { target: Element; isIntersecting: boolean }[]) => void
let fire: Cb = () => {}
const observed = new Set<Element>()

beforeEach(() => {
  observed.clear()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: Cb) {
        fire = cb
      }
      observe(el: Element) {
        observed.add(el)
      }
      unobserve(el: Element) {
        observed.delete(el)
      }
      disconnect() {}
    },
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function Probe() {
  const [ref, live] = useOnScreen<HTMLDivElement>()
  return (
    <div ref={ref} data-testid="probe">
      {live ? 'live' : 'still'}
    </div>
  )
}

describe('useOnScreen (#297)', () => {
  it('is live only while the element is near the screen, and follows it back', () => {
    render(<Probe />)
    const el = screen.getByTestId('probe')
    expect(observed.has(el)).toBe(true)
    expect(el.textContent).toBe('still')
    act(() => fire([{ target: el, isIntersecting: true }]))
    expect(el.textContent).toBe('live')
    act(() => fire([{ target: el, isIntersecting: false }]))
    expect(el.textContent).toBe('still')
    act(() => fire([{ target: el, isIntersecting: true }]))
    expect(el.textContent).toBe('live')
  })

  it('pauses while the tab is hidden', () => {
    render(<Probe />)
    const el = screen.getByTestId('probe')
    act(() => fire([{ target: el, isIntersecting: true }]))
    const vis = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(el.textContent).toBe('still')
    vis.mockReturnValue('visible')
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(el.textContent).toBe('live')
  })

  it('stops observing when the element unmounts', () => {
    const { unmount } = render(<Probe />)
    expect(observed.size).toBe(1)
    unmount()
    expect(observed.size).toBe(0)
  })

  it('is always live where IntersectionObserver is missing', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    render(<Probe />)
    expect(screen.getByTestId('probe').textContent).toBe('live')
  })
})

describe('OffScreen context', () => {
  function Leaf() {
    return <span data-testid="leaf">{useOffScreen() ? 'off' : 'on'}</span>
  }
  it('defaults to on-screen, and leaves read what the figure provides', () => {
    const { rerender } = render(<Leaf />)
    expect(screen.getByTestId('leaf').textContent).toBe('on')
    rerender(
      <OffScreen.Provider value>
        <Leaf />
      </OffScreen.Provider>,
    )
    expect(screen.getByTestId('leaf').textContent).toBe('off')
  })
})

describe('usePhase', () => {
  it('holds while paused and carries on from there', () => {
    let now = 0
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.stubGlobal('cancelAnimationFrame', () => frames.splice(0))
    const tick = (ms: number) =>
      act(() => {
        now += ms
        const f = frames.splice(0)
        for (const cb of f) cb(now)
      })
    function P({ on }: { on: boolean }) {
      return <span data-testid="p">{usePhase(on).toFixed(1)}</span>
    }
    const { rerender } = render(<P on />)
    tick(0)
    tick(1000)
    expect(screen.getByTestId('p').textContent).toBe('1.0')
    rerender(<P on={false} />)
    now += 5000 // scrolled away for five seconds
    expect(screen.getByTestId('p').textContent).toBe('1.0')
    rerender(<P on />)
    tick(0)
    tick(500)
    expect(screen.getByTestId('p').textContent).toBe('1.5')
  })
})

describe('Pause animations switch (#309)', () => {
  afterEach(() => setMotionPaused(false))
  function Reduce() {
    return <span data-testid="r">{useReducedMotion() ? 'still' : 'moving'}</span>
  }
  it('reduces motion app-wide, marks <html>, and is remembered', async () => {
    const user = userEvent.setup()
    render(
      <>
        <MotionToggle />
        <Reduce />
      </>,
    )
    const btn = screen.getByRole('button', { name: 'Pause animations' })
    expect(btn.getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByTestId('r').textContent).toBe('moving')
    await user.click(btn)
    expect(screen.getByRole('button', { name: 'Play animations' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByTestId('r').textContent).toBe('still')
    expect(document.documentElement.classList.contains('no-motion')).toBe(true)
    expect(localStorage.getItem('knotical.motion')).toBe('paused')
    await user.click(screen.getByRole('button', { name: 'Play animations' }))
    expect(screen.getByTestId('r').textContent).toBe('moving')
    expect(document.documentElement.classList.contains('no-motion')).toBe(false)
    expect(localStorage.getItem('knotical.motion')).toBe('on')
  })
})
