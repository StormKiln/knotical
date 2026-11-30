// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, RouterProvider, createMemoryRouter } from 'react-router-dom'
import { Link, useNav } from './transitionLinks'
import { setMotionPaused } from '../lib/motion'

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as unknown as typeof window.matchMedia
})

const start = vi.fn((cb: () => unknown) => {
  void Promise.resolve().then(cb)
  const done = Promise.resolve()
  return { ready: done, finished: done, updateCallbackDone: done, skipTransition() {} }
})

function Page({ to }: { to: string }) {
  const nav = useNav()
  return (
    <>
      <Link to={to}>go</Link>
      <Link to={{ pathname: '/', search: '?lesson=x' }} replace>
        jump
      </Link>
      <Link to={{ pathname: '/', search: '?lesson=y' }}>same page</Link>
      <button onClick={() => nav('/elsewhere')}>nav</button>
      <button onClick={() => nav('/?lesson=z')}>nav same page</button>
    </>
  )
}
const app = () => createMemoryRouter([{ path: '*', element: <Page to="/next" /> }])

afterEach(() => {
  cleanup()
  setMotionPaused(false)
  delete (document as unknown as { startViewTransition?: unknown }).startViewTransition
  start.mockClear()
})

describe('page transitions (#430)', () => {
  it('wrap link and navigate() navigations in a view transition on a data router', async () => {
    ;(document as unknown as { startViewTransition: unknown }).startViewTransition = start
    const user = userEvent.setup()
    render(<RouterProvider router={app()} />)
    await user.click(screen.getByRole('link', { name: 'go' }))
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(1))
    await user.click(screen.getByRole('button', { name: 'nav' }))
    await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(2))
  })

  it('leave in-page jumps (replace, or the same page) alone', async () => {
    ;(document as unknown as { startViewTransition: unknown }).startViewTransition = start
    const user = userEvent.setup()
    const router = app()
    render(<RouterProvider router={router} />)
    await user.click(screen.getByRole('link', { name: 'jump' }))
    await user.click(screen.getByRole('link', { name: 'same page' }))
    await user.click(screen.getByRole('button', { name: 'nav same page' }))
    expect(router.state.location.search).toBe('?lesson=z')
    expect(start).not.toHaveBeenCalled()
  })

  it('do nothing under the Pause switch', async () => {
    ;(document as unknown as { startViewTransition: unknown }).startViewTransition = start
    setMotionPaused(true)
    const user = userEvent.setup()
    render(<RouterProvider router={app()} />)
    await user.click(screen.getByRole('link', { name: 'go' }))
    await user.click(screen.getByRole('button', { name: 'nav' }))
    expect(start).not.toHaveBeenCalled()
  })

  it('do nothing where the API is missing, and work on a plain (non-data) router', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<RouterProvider router={app()} />)
    await user.click(screen.getByRole('link', { name: 'go' }))
    unmount()
    ;(document as unknown as { startViewTransition: unknown }).startViewTransition = start
    render(
      <MemoryRouter>
        <Page to="/next" />
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('link', { name: 'go' }))
    expect(start).not.toHaveBeenCalled()
  })
})
