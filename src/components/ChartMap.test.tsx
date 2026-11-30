// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { ChartMap } from './ChartMap'

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})
afterEach(() => {
  cleanup()
  delete (document as unknown as { startViewTransition?: unknown }).startViewTransition
})

describe('ChartMap mock exam buoy', () => {
  it('is a link that goes through the page transition', async () => {
    const start = vi.fn((cb: () => unknown) => {
      void Promise.resolve().then(cb)
      const done = Promise.resolve()
      return { ready: done, finished: done, updateCallbackDone: done, skipTransition() {} }
    })
    ;(document as unknown as { startViewTransition: unknown }).startViewTransition = start
    const router = createMemoryRouter([{ path: '*', element: <ChartMap /> }])
    render(<RouterProvider router={router} />)
    const link = screen.getByRole('link', { name: /mock exam/i })
    expect(link.getAttribute('href')).toBe('/exam')
    await userEvent.setup().click(link)
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(1))
    expect(router.state.location.pathname).toBe('/exam')
  })
})
